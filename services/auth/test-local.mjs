// Run only against the development database, auth service and loopback Mailpit instance.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { test } from 'node:test';

const auth = 'http://127.0.0.1:4381/api/auth/';
const inbox = 'http://127.0.0.1:4383/api/v1/';
async function post(path, body, headers = {}) {
  const request = () => fetch(auth + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1:4381', ...headers }, body: JSON.stringify(body),
  });
  const response = await request();
  if (response.status !== 429) return response;
  const seconds = Math.max(1, Number(response.headers.get('retry-after')) || 60);
  await new Promise(resolve => setTimeout(resolve, (seconds + 1) * 1000));
  return request();
}
async function deliveredCode(email, previous) {
  for (let i = 0; i < 30; i++) {
    const { messages } = await (await fetch(inbox + 'messages')).json();
    const mail = messages.find(m => m.ID !== previous && m.To.some(to => to.Address === email));
    if (mail) {
      const content = await (await fetch(inbox + 'message/' + mail.ID)).json();
      const match = /\b\d{6}\b/.exec(content.Text);
      assert.ok(match, 'Expected a delivered six-digit code');
      return { id: mail.ID, code: match[0] };
    }
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  assert.fail('The test email did not arrive');
}
test('signup and returning login preserve identity, consume codes and revoke sessions', async () => {
  const email = 'test-' + randomUUID() + '@veil.test';
  let userID, previous;
  const originalURL = new URL('../../apps/mobile/modules/veil-recovery/ios/Fixtures.bundle/sample.png', import.meta.url);
  const original = await readFile(originalURL);
  const localFiles = 'http://127.0.0.1:4381/api/local/files';
  let storedID;
  assert.equal((await fetch(localFiles)).status, 401);
  for (let i = 0; i < 2; i++) {
    const sent = await post('email-otp/send-verification-otp', { email, type: 'sign-in' });
    assert.equal(sent.status, 200);
    const { code, id } = await deliveredCode(email, previous);
    previous = id;
    const signIn = otp => post('sign-in/email-otp', { email, otp });
    const wrong = (code[0] === '0' ? '1' : '0') + code.slice(1);
    assert.equal((await signIn(wrong)).ok, false);
    const signedIn = await signIn(code);
    assert.equal(signedIn.status, 200);
    const cookie = signedIn.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
    const session = async () => (await fetch(auth + 'get-session', { headers: { cookie } })).json();
    const { user } = await session();
    assert.equal(user.email, email);
    assert.equal(user.emailVerified, true);
    if (i === 0) userID = user.id;
    else assert.equal(user.id, userID);
    if (i === 0) {
      const headers = { cookie, 'Content-Type': 'application/octet-stream', 'X-Veil-Account': user.id, 'X-Veil-Name': 'sample.png' };
      const upload = () => fetch(localFiles, { method: 'POST', headers, body: original });
      const saved = await upload();
      assert.equal(saved.status, 201);
      const entry = await saved.json();
      storedID = entry.id;
      assert.equal(entry.bytes, original.length);
      assert.equal(entry.digest, createHash('sha256').update(original).digest('hex'));
      const previews=await Promise.all(Array.from({length:6},async()=>{
        const preview=await fetch(localFiles+'/'+storedID+'/preview',{headers:{cookie}});
        assert.equal(preview.status,200);
        assert.equal(preview.headers.get('content-type'),'image/jpeg');
        return Buffer.from(await preview.arrayBuffer()).length;
      }));
      assert.ok(previews.every(size=>size>0));
      const retry = await upload();
      assert.equal(retry.status, 200);
      assert.equal((await retry.json()).id, storedID);
    } else {
      const list = await (await fetch(localFiles, { headers: { cookie } })).json();
      assert.deepEqual(list.files.map(f => f.id), [storedID]);
      assert.ok(list.sessions.some(s=>s.current));
      assert.ok(list.sessions.every(s=>!('token' in s)));
      const headers = {cookie,'X-Veil-Account':userID};
      const create = await fetch(localFiles+'/folders',{method:'POST',headers:{...headers,'X-Veil-Name':'Trips'}});
      assert.equal(create.status,201);
      const folder = (await create.json()).id;
      const edit = (action, extra={})=>fetch(localFiles+'/'+storedID+'/'+action,{method:'POST',headers:{...headers,...extra}});
      assert.equal((await edit('move',{'X-Veil-Folder':folder})).status,200);
      const catalogue=async()=> (await fetch(localFiles,{headers})).json();
      assert.equal((await catalogue()).files[0].folderId,folder);
      assert.equal((await edit('trash')).status,200);
      assert.equal((await catalogue()).files.length,0);
      assert.equal((await catalogue()).trash[0].id,storedID);
      assert.equal((await fetch(localFiles+'/'+storedID,{headers})).status,404);
      assert.equal((await edit('restore')).status,200);
      assert.equal((await catalogue()).files[0].folderId,folder);
      const reopened = await fetch(localFiles + '/' + storedID, { headers: { cookie } });
      assert.equal(reopened.status, 200);
      assert.deepEqual(Buffer.from(await reopened.arrayBuffer()), original);
    }
    assert.equal((await signIn(code)).ok, false);
    assert.equal((await post('sign-out', {}, { cookie })).status, 200);
    assert.equal(await session(), null);
    assert.equal((await fetch(localFiles + '/' + storedID, { headers: { cookie } })).status, 401);
  }
  const other = 'other-' + randomUUID() + '@veil.test';
  assert.equal((await post('email-otp/send-verification-otp', { email: other, type: 'sign-in' })).status, 200);
  const otherCode = await deliveredCode(other);
  const otherLogin = await post('sign-in/email-otp', { email: other, otp: otherCode.code });
  assert.equal(otherLogin.status, 200);
  const otherCookie = otherLogin.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  const headers = { cookie: otherCookie };
  assert.deepEqual((await (await fetch(localFiles, { headers })).json()).files, []);
  assert.equal((await fetch(localFiles + '/' + storedID, { headers })).status, 404);
  const otherID=(await (await fetch(auth+'get-session',{headers})).json()).user.id;
  for(const action of ['trash','restore','move'])
    assert.equal((await fetch(localFiles+'/'+storedID+'/'+action,{method:'POST',headers:{...headers,'X-Veil-Account':otherID}})).status,404);
  assert.equal((await post('sign-out', {}, headers)).status, 200);
});
