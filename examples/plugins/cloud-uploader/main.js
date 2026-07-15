/**
 * Cloud Uploader — finished bounces straight to Dropbox, Box, or Samply.
 *
 * During a run it remembers every completed bounce; when the run finishes it
 * lists the output folders, matches the files that were just created, and
 * uploads them. Files over ~60 MB are skipped (API limit) — enable "MP3s
 * only" for guaranteed-small uploads.
 *
 * Demonstrates: files:read + binary network uploads + settings, together.
 *
 * Tokens (all free to create):
 *   Dropbox — dropbox.com/developers/apps → create app → scoped access with
 *             files.content.write → Generate access token
 *   Box     — app.box.com/developers/console → create app → Developer Token
 *   Samply  — samply.app → Settings → API → create token; destination is the
 *             project id from your project's URL
 */

const subs = [];
const MAX_BYTES = 60 * 1024 * 1024;
const AUDIO_EXT = ['.wav', '.aif', '.aiff', '.mp3', '.m4a', '.flac'];

let delivered = []; // { folder, name } collected during the current run
const uploadedThisSession = new Set();

function sanitize(name) {
  return name.replace(/[/\\:*?"<>|]/g, '_');
}

function extOf(name) {
  const i = name.lastIndexOf('.');
  return i === -1 ? '' : name.slice(i).toLowerCase();
}

function mimeOf(name) {
  const map = {
    '.wav': 'audio/wav', '.aif': 'audio/aiff', '.aiff': 'audio/aiff',
    '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.flac': 'audio/flac',
  };
  return map[extOf(name)] || 'application/octet-stream';
}

/** Dropbox-API-Arg headers must be ASCII — escape anything else. */
function asciiJson(obj) {
  return JSON.stringify(obj).replace(/[-￿]/g, function (c) {
    return '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4);
  });
}

async function uploadDropbox(ctx, token, folder, fname, bytes) {
  const path = (folder.startsWith('/') ? folder : '/' + folder).replace(/\/+$/, '') + '/' + fname;
  const res = await ctx.fetch('https://content.dropboxapi.com/2/files/upload', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Dropbox-API-Arg': asciiJson({ path: path, mode: 'add', autorename: true, mute: true }),
      'Content-Type': 'application/octet-stream',
    },
    body: bytes,
  });
  if (!res.ok) throw new Error('Dropbox ' + res.status + ': ' + (await res.text()).slice(0, 120));
}

async function uploadBox(ctx, token, folderId, fname, bytes) {
  // Hand-built multipart/form-data: attributes JSON part + binary file part.
  const boundary = '----mixbridge' + Math.random().toString(36).slice(2);
  const enc = new TextEncoder();
  const attributes = JSON.stringify({ name: fname, parent: { id: String(folderId || '0') } });
  const head = enc.encode(
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="attributes"\r\n\r\n' +
    attributes + '\r\n' +
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="file"; filename="' + fname.replace(/"/g, '') + '"\r\n' +
    'Content-Type: application/octet-stream\r\n\r\n'
  );
  const tail = enc.encode('\r\n--' + boundary + '--\r\n');
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0);
  body.set(bytes, head.length);
  body.set(tail, head.length + bytes.length);

  const res = await ctx.fetch('https://upload.box.com/api/2.0/files/content', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'multipart/form-data; boundary=' + boundary,
    },
    body: body,
  });
  if (!res.ok && res.status !== 409) {
    throw new Error('Box ' + res.status + ': ' + (await res.text()).slice(0, 120));
  }
  if (res.status === 409) throw new Error('Box: "' + fname + '" already exists in that folder');
}

async function uploadSamply(ctx, token, projectId, fname, bytes) {
  // Step 1: ask Samply for a signed upload URL.
  const create = await ctx.fetch(
    'https://samply.app/api/v0/projects/' + encodeURIComponent(projectId) + '/files',
    {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: fname, mimeType: mimeOf(fname), size: bytes.length }),
    }
  );
  if (!create.ok) throw new Error('Samply ' + create.status + ': ' + (await create.text()).slice(0, 120));
  const info = await create.json();

  // Step 2: PUT the bytes to the signed URL (Google Cloud Storage).
  const put = await ctx.fetch(info.url, {
    method: 'PUT',
    headers: {
      'x-goog-meta-destination': info.metadata.destination,
      'x-goog-meta-projectid': info.metadata.projectid,
      'x-goog-meta-boxpath': info.metadata.boxpath,
      'Content-Type': info.contentType,
    },
    body: bytes,
  });
  if (!put.ok) throw new Error('Samply upload ' + put.status);
}

async function runUploads(ctx) {
  const batch = delivered;
  delivered = [];
  if (batch.length === 0) return;

  const [provider, token, destination, mp3Only] = await Promise.all([
    ctx.settings.get('provider'),
    ctx.settings.get('accessToken'),
    ctx.settings.get('destination'),
    ctx.settings.get('mp3Only'),
  ]);
  const prov = String(provider || '').trim().toLowerCase();
  if (!prov) return; // not configured — stay silent
  if (!['dropbox', 'box', 'samply'].includes(prov)) {
    ctx.ui.notify('Cloud Uploader: unknown provider "' + prov + '"', 'warning');
    return;
  }
  if (!token || !destination) {
    ctx.ui.notify('Cloud Uploader: add your token and destination in Settings → Extensions', 'warning');
    return;
  }

  // Find the actual files each bounce produced (main file, per-source files, MP3 copies).
  const byFolder = {};
  for (const d of batch) {
    if (!byFolder[d.folder]) byFolder[d.folder] = [];
    byFolder[d.folder].push(sanitize(d.name).toLowerCase());
  }

  const toUpload = [];
  for (const folder of Object.keys(byFolder)) {
    if (!folder) continue;
    let names;
    try {
      names = await ctx.files.list(folder);
    } catch (e) {
      ctx.log.warn('Could not list ' + folder + ': ' + e.message);
      continue;
    }
    for (const fname of names) {
      const lower = fname.toLowerCase();
      if (!AUDIO_EXT.includes(extOf(lower))) continue;
      if (mp3Only === true && extOf(lower) !== '.mp3') continue;
      if (!byFolder[folder].some((stem) => lower.startsWith(stem))) continue;
      const key = folder + '/' + fname;
      if (uploadedThisSession.has(key)) continue;
      toUpload.push({ folder: folder, fname: fname, key: key });
    }
  }

  if (toUpload.length === 0) return;
  const label = prov === 'dropbox' ? 'Dropbox' : prov === 'box' ? 'Box' : 'Samply';
  ctx.ui.notify('Uploading ' + toUpload.length + ' file' + (toUpload.length === 1 ? '' : 's') + ' to ' + label + '…');

  let ok = 0;
  let failed = 0;
  for (const item of toUpload) {
    try {
      const bytes = await ctx.files.read(item.folder + '/' + item.fname);
      if (bytes.length > MAX_BYTES) {
        ctx.log.warn('Skipped (over 60 MB): ' + item.fname);
        failed++;
        continue;
      }
      if (prov === 'dropbox') await uploadDropbox(ctx, token, String(destination), item.fname, bytes);
      else if (prov === 'box') await uploadBox(ctx, token, String(destination), item.fname, bytes);
      else await uploadSamply(ctx, token, String(destination), item.fname, bytes);
      uploadedThisSession.add(item.key);
      ok++;
      ctx.log.info('Uploaded: ' + item.fname);
    } catch (e) {
      failed++;
      ctx.log.error('Upload failed for ' + item.fname + ': ' + e.message);
    }
  }

  if (failed === 0) {
    ctx.ui.notify(label + ': ' + ok + ' file' + (ok === 1 ? '' : 's') + ' uploaded ✓');
  } else {
    ctx.ui.notify(label + ': ' + ok + ' uploaded, ' + failed + ' failed — see support log', 'warning');
  }
}

export default {
  activate(ctx) {
    subs.push(
      ctx.on('bounce.completed', ({ item, outputFolder }) => {
        if (outputFolder) delivered.push({ folder: outputFolder.replace(/\/+$/, ''), name: item.outputName });
      })
    );
    subs.push(ctx.on('run.completed', () => { runUploads(ctx).catch((e) => ctx.log.error(e.message)); }));
    subs.push(ctx.on('batch.completed', () => { runUploads(ctx).catch((e) => ctx.log.error(e.message)); }));
    ctx.log.info('Cloud Uploader active');
  },

  deactivate() {
    for (const off of subs) off();
    subs.length = 0;
    delivered = [];
  },
};
