// One-time copy of Careers data from the old project (studio-4915153616-f59af)
// into the main project (studio-5037599641-c95bb): job posts, applications and resume files.
//
//   Preview (changes nothing):  node tools/migrate_careers.mjs --old OLD_KEY.json --new MAIN_KEY.json
//   Copy:                       node tools/migrate_careers.mjs --old OLD_KEY.json --new MAIN_KEY.json --go
//
// OLD_KEY / MAIN_KEY are service account key files downloaded from each project
// (Project settings > Service accounts > Generate new private key). Delete both files afterwards.
// Safe to run again: anything already in the main project is skipped, never overwritten.
// Nothing is deleted from the old project.

import fs from 'fs';
import crypto from 'crypto';

const OLD_PROJECT = 'studio-4915153616-f59af';
const NEW_PROJECT = 'studio-5037599641-c95bb';
const COLLECTIONS = ['jobs', 'applicants'];
const FIRESTORE = process.env.MIGRATE_FIRESTORE_BASE || 'https://firestore.googleapis.com/v1';
const STORAGE = process.env.MIGRATE_STORAGE_BASE || 'https://storage.googleapis.com';

function arg(name) {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const GO = process.argv.includes('--go');
const OLD_BUCKET = arg('--old-bucket') || `${OLD_PROJECT}.firebasestorage.app`;
const NEW_BUCKET = arg('--new-bucket') || `${NEW_PROJECT}.firebasestorage.app`;

function fail(message) {
  console.error('\nStopped: ' + message);
  process.exit(1);
}

// ---------- Sign in with a service account key ----------
async function accessToken(file, expectedProject) {
  if (process.env.MIGRATE_TEST_TOKEN) return process.env.MIGRATE_TEST_TOKEN;
  if (!file || !fs.existsSync(file)) fail(`key file not found: ${file || '(none given)'}`);
  let key;
  try { key = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { fail(`${file} is not a valid key file.`); }
  if (key.project_id !== expectedProject) {
    fail(`${file} belongs to project "${key.project_id}", but ${expectedProject} was expected. Check you used the right key for --old and --new.`);
  }
  const now = Math.floor(Date.now() / 1000);
  const part = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({
    iss: key.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  });
  const jwt = unsigned + '.' + crypto.sign('RSA-SHA256', Buffer.from(unsigned), key.private_key).toString('base64url');
  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt })
  });
  if (!resp.ok) fail(`Google refused the key for ${expectedProject} (${resp.status}).`);
  return (await resp.json()).access_token;
}

async function call(url, token, options = {}) {
  const resp = await fetch(url, { ...options, headers: { Authorization: 'Bearer ' + token, ...(options.headers || {}) } });
  return resp;
}
async function json(url, token, options) {
  const resp = await call(url, token, options);
  if (!resp.ok) throw new Error(`${resp.status} ${(await resp.text()).slice(0, 200)}`);
  return resp.json();
}

// ---------- Firestore ----------
const docsBase = project => `${FIRESTORE}/projects/${project}/databases/(default)/documents`;

async function listDocs(project, token, collection) {
  const out = [];
  let pageToken = '';
  do {
    const data = await json(`${docsBase(project)}/${collection}?pageSize=300${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`, token);
    (data.documents || []).forEach(d => out.push(d));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return out;
}

async function rootCollections(project, token) {
  const data = await json(`${docsBase(project)}:listCollectionIds`, token, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pageSize: 100 })
  });
  return data.collectionIds || [];
}

const docId = d => d.name.split('/').pop();

// ---------- Storage ----------
async function listObjects(bucket, token, prefix) {
  const out = [];
  let pageToken = '';
  do {
    const data = await json(`${STORAGE}/storage/v1/b/${encodeURIComponent(bucket)}/o?prefix=${encodeURIComponent(prefix)}${pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : ''}`, token);
    (data.items || []).forEach(o => out.push(o));
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return out;
}

async function bucketExists(bucket, token) {
  const resp = await call(`${STORAGE}/storage/v1/b/${encodeURIComponent(bucket)}`, token);
  return resp.ok;
}

async function download(bucket, path, token) {
  const resp = await call(`${STORAGE}/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(path)}?alt=media`, token);
  if (!resp.ok) throw new Error(`download ${path}: ${resp.status}`);
  return Buffer.from(await resp.arrayBuffer());
}

async function upload(bucket, path, data, contentType, token) {
  const boundary = 'solis' + crypto.randomBytes(8).toString('hex');
  const meta = { name: path, contentType, metadata: { firebaseStorageDownloadTokens: crypto.randomUUID() } };
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`),
    data,
    Buffer.from(`\r\n--${boundary}--`)
  ]);
  // ifGenerationMatch=0: only create, never overwrite an existing file.
  const resp = await call(`${STORAGE}/upload/storage/v1/b/${encodeURIComponent(bucket)}/o?uploadType=multipart&ifGenerationMatch=0`, token, {
    method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body
  });
  if (resp.status === 412) return 'exists';
  if (!resp.ok) throw new Error(`upload ${path}: ${resp.status} ${(await resp.text()).slice(0, 200)}`);
  return 'uploaded';
}

// Older applications stored a download link instead of a file path.
function pathFromLink(link) {
  const m = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/([^/]+)\/o\/([^?]+)/.exec(link || '');
  return m ? { bucket: m[1], path: decodeURIComponent(m[2]) } : null;
}
const LINK_FIELDS = ['resumeUrl', 'resumeURL', 'resumeLink', 'resume'];
const newPathFor = oldPath => oldPath.startsWith('resumes/') && !oldPath.slice(8).includes('/')
  ? oldPath : 'resumes/' + oldPath.split('/').pop();

function contentTypeFor(path, given) {
  if (given) return given;
  const ext = path.toLowerCase().split('.').pop();
  return ext === 'pdf' ? 'application/pdf' : ext === 'doc' ? 'application/msword'
    : ext === 'docx' ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/octet-stream';
}

// ---------- Main ----------
async function main() {
  console.log(GO ? 'COPY MODE: data will be written to the main project.\n' : 'PREVIEW ONLY: nothing will be changed. Add --go to copy.\n');
  const oldToken = await accessToken(arg('--old'), OLD_PROJECT);
  const newToken = await accessToken(arg('--new'), NEW_PROJECT);

  const others = (await rootCollections(OLD_PROJECT, oldToken)).filter(c => !COLLECTIONS.includes(c));
  if (others.length) console.log(`Note: the old project also has ${others.join(', ')}. These are not copied.\n`);

  // Files in the old bucket
  const oldFiles = new Map();
  if (await bucketExists(OLD_BUCKET, oldToken)) {
    for (const o of await listObjects(OLD_BUCKET, oldToken, '')) oldFiles.set(o.name, o);
  } else {
    console.log(`Note: old storage bucket ${OLD_BUCKET} was not found; no resume files to copy.`);
  }
  if (!(await bucketExists(NEW_BUCKET, newToken))) {
    fail(`the main project has no storage bucket ${NEW_BUCKET}. Turn on Storage in the main project first.`);
  }
  const newFiles = new Set((await listObjects(NEW_BUCKET, newToken, 'resumes/')).map(o => o.name));

  // Documents
  const plan = { docs: [], files: new Map(), skippedDocs: 0, missingFiles: [] };
  for (const col of COLLECTIONS) {
    const existing = new Set((await listDocs(NEW_PROJECT, newToken, col)).map(docId));
    const docs = await listDocs(OLD_PROJECT, oldToken, col);
    let added = 0;
    for (const d of docs) {
      const id = docId(d);
      if (existing.has(id)) { plan.skippedDocs++; continue; }
      const fields = { ...(d.fields || {}) };
      if (col === 'applicants') {
        let oldPath = fields.resumePath && fields.resumePath.stringValue;
        if (!oldPath) {
          for (const f of LINK_FIELDS) {
            const link = pathFromLink(fields[f] && fields[f].stringValue);
            if (link) { oldPath = link.path; break; }
          }
        }
        if (oldPath) {
          const target = newPathFor(oldPath);
          fields.resumePath = { stringValue: target };
          LINK_FIELDS.forEach(f => { if (pathFromLink(fields[f] && fields[f].stringValue)) delete fields[f]; });
          if (oldFiles.has(oldPath)) plan.files.set(target, oldPath);
          else if (!newFiles.has(target)) plan.missingFiles.push(`${id}: ${oldPath}`);
        }
      }
      plan.docs.push({ col, id, fields });
      added++;
    }
    console.log(`${col}: ${docs.length} in old project, ${added} to copy, ${docs.length - added} already copied`);
  }
  // Resume files not linked to any application are copied too, so nothing is lost.
  for (const name of oldFiles.keys()) {
    if (name.startsWith('resumes/') && ![...plan.files.values()].includes(name)) plan.files.set(newPathFor(name), name);
  }
  for (const target of [...plan.files.keys()]) if (newFiles.has(target)) plan.files.delete(target);
  console.log(`resume files: ${oldFiles.size} in old project, ${plan.files.size} to copy`);
  if (plan.missingFiles.length) {
    console.log(`\n${plan.missingFiles.length} application(s) point to a resume file that no longer exists in the old project:`);
    plan.missingFiles.slice(0, 20).forEach(m => console.log('  ' + m));
  }

  if (!GO) {
    console.log('\nPreview finished. Nothing was changed.');
    return;
  }

  // Copy files first, so every copied application can open its resume.
  let done = 0;
  for (const [target, source] of plan.files) {
    const data = await download(OLD_BUCKET, source, oldToken);
    await upload(NEW_BUCKET, target, data, contentTypeFor(source, oldFiles.get(source).contentType), newToken);
    done++;
    if (done % 10 === 0) console.log(`  files copied: ${done}/${plan.files.size}`);
  }
  console.log(`Files copied: ${done}`);

  // Then documents, in groups. currentDocument.exists=false: never overwrite.
  for (let i = 0; i < plan.docs.length; i += 200) {
    const writes = plan.docs.slice(i, i + 200).map(d => ({
      update: { name: `projects/${NEW_PROJECT}/databases/(default)/documents/${d.col}/${d.id}`, fields: d.fields },
      currentDocument: { exists: false }
    }));
    await json(`${docsBase(NEW_PROJECT)}:commit`, newToken, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes })
    });
  }
  console.log(`Records copied: ${plan.docs.length}`);
  console.log('\nDone. Open Careers admin to check, then delete both key files.');
}

main().catch(err => fail(err.message));
