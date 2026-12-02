// Run only in the isolated compose.local.yml app container.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { Pool } = require('pg');
const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const storage = new S3Client({ endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION, forcePathStyle: true, credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY } });
const ids = [];
const photos = [];
const prefix = `integration-${crypto.randomUUID()}`;
// Load the real store and database modules outside Next's server-only boundary.
function loadServerModule(path, imports = {}) {
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', code)((name) => name === 'server-only' ? {} : imports[name] ?? require(name), loaded, loaded.exports);
  return loaded.exports;
}
const db = loadServerModule('lib/db.ts');
const store = loadServerModule('lib/group-album-store.ts', { '@/lib/db': db });
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
function form(kind, overrides = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ kind, section: 'D', year: '2026', name: prefix, reception_name: 'Testnollningen', ...overrides })) data.set(key, value);
  return data;
}
async function post(data, expected) {
  const response = await fetch('http://localhost:3000/api/group-albums', { method: 'POST', body: data });
  const json = await response.json();
  assert.equal(response.status, expected, JSON.stringify(json));
}
(async () => {
  assert.match(process.env.DATABASE_URL, /@db:5432\/nolledansa$/);
  const { encode } = await import('next-auth/jwt');
  const adminToken = await encode({ token: { name: 'Local integration admin', email: 'test@example.invalid', sub: 'local-integration' }, secret: process.env.AUTH_SECRET, salt: 'authjs.session-token' });
  for (const kind of ['pepp', 'phos']) {
    const missing = form(kind, { name: ' ' });
    await post(missing, 400);
    await post(form(kind), 400);
    const excessive = form(kind);
    for (let i = 0; i < 16; i++) excessive.append('photos', new Blob([png], { type: 'image/png' }), 'group.png');
    await post(excessive, 400);
    const fake = form(kind);
    fake.append('photos', new Blob(['<svg></svg>'], { type: 'image/png' }), 'fake.png');
    await post(fake, 400);
    const valid = form(kind, { year: '26', reception_name: '' });
    for (let i = 0; i < 15; i++) valid.append('photos', new Blob([png], { type: 'image/png' }), 'group.png');
    await post(valid, 201);
    const album = (await pool.query('select * from group_albums where name=$1 and kind=$2', [prefix, kind])).rows[0];
    ids.push(album.id); photos.push(...album.photos);
    assert.equal(album.status, 'pending');
    assert.equal(album.year, '2026');
    assert.equal(album.reception_name, '');
    assert.equal(album.photos.length, 15);
    const adminResponse = await fetch('http://localhost:3000/admin', { headers: { Cookie: `authjs.session-token=${adminToken}` } });
    assert.equal(adminResponse.status, 200);
    assert.ok((await adminResponse.text()).includes(prefix), 'Admin should see the pending album');
    const loggedOut = await fetch('http://localhost:3000/admin');
    assert.ok(!(await loggedOut.text()).includes(prefix), 'Anonymous visitors must not see the admin queue');
    const pageBefore = await (await fetch(`http://localhost:3000/${kind}`)).text();
    assert.ok(!pageBefore.includes(prefix), 'Pending album must not be public');
    await store.resolveGroupAlbum(album.id, false, true);
    const page = await (await fetch(`http://localhost:3000/${kind}`)).text();
    assert.ok(page.includes(prefix), 'Approved album should be public');
    const photo = await fetch(`http://localhost:3000${album.photos[0]}`);
    assert.equal(photo.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), png);
    const edit = form(kind, { album_id: album.id, name: `${prefix}-edited`, reception_name: '' });
    album.photos.slice(0, 14).forEach((url) => edit.append('retained', url));
    edit.append('photos', new Blob([png], { type: 'image/png' }), 'new-first.png');
    edit.set('photo_order', JSON.stringify(Array.from({ length: 15 }, (_, i) => 14 - i)));
    await post(edit, 201);
    const unchanged = (await pool.query('select name from group_albums where id=$1', [album.id])).rows[0];
    assert.equal(unchanged.name, prefix);
    const proposal = (await pool.query('select * from group_album_edits where album_id=$1', [album.id])).rows[0];
    photos.push(proposal.photos[0]);
    assert.ok(!album.photos.includes(proposal.photos[0]), 'A new upload can be moved before existing photos');
    assert.deepEqual(proposal.photos.slice(1), album.photos.slice(0, 14).reverse());
    assert.equal(proposal.name, `${prefix}-edited`);
    assert.equal(proposal.status, 'pending');
    assert.equal(proposal.reception_name, '');
    await store.resolveGroupAlbum(proposal.id, true, true);
    assert.deepEqual((await pool.query('select photos from group_albums where id=$1', [album.id])).rows[0].photos, proposal.photos);
    assert.equal((await pool.query('select name from group_albums where id=$1', [album.id])).rows[0].name, `${prefix}-edited`);
    await assert.rejects(store.resolveGroupAlbum(proposal.id, true, true), /redan hanterats/);
    const rejected = form(kind, { album_id: album.id, name: `${prefix}-rejected` });
    rejected.append('retained', album.photos[0]);
    await post(rejected, 201);
    const rejectedId = (await pool.query("select id from group_album_edits where album_id=$1 and status='pending'", [album.id])).rows[0].id;
    await store.resolveGroupAlbum(rejectedId, true, false);
    assert.equal((await pool.query('select name from group_albums where id=$1', [album.id])).rows[0].name, `${prefix}-edited`);
    const foreign = form(kind, { album_id: album.id });
    foreign.append('retained', '/api/object?key=other-image');
    await post(foreign, 400);
    for (const order of ['[0,0]', '[1]', '[-1]', '[0.5]', 'null', 'not-json']) {
      const invalidOrder = form(kind, { album_id: album.id });
      invalidOrder.append('retained', proposal.photos[0]);
      invalidOrder.set('photo_order', order);
      await post(invalidOrder, 400);
    }
    console.log(`${kind}: required fields, 15-photo limit, image validation, upload, moderation visibility, edit isolation, approval and rejection passed.`);
  }
  const unnamed = form('phos', { name: '', reception_name: prefix });
  unnamed.append('photos', new Blob([png], { type: 'image/png' }), 'group.png');
  await post(unnamed, 201);
  const unnamedAlbum = (await pool.query('select * from group_albums where reception_name=$1', [prefix])).rows[0];
  ids.push(unnamedAlbum.id); photos.push(...unnamedAlbum.photos);
  assert.equal(unnamedAlbum.name, 'Ph\u00f8s 2026');
  const unnamedEdit = form('phos', { album_id: unnamedAlbum.id, name: '', reception_name: '' });
  await store.resolveGroupAlbum(unnamedAlbum.id, false, true);
  unnamedEdit.append('retained', unnamedAlbum.photos[0]);
  await post(unnamedEdit, 201);
  console.log('Optional reception names and phos without a group-name field passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => {
  await pool.query('delete from group_albums where id=any($1::uuid[])', [ids]);
  await Promise.all(photos.map((url) => storage.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key: new URL(url, 'http://localhost').searchParams.get('key') }))));
  await pool.end();
  await global.__nolledansaPool?.end();
});
