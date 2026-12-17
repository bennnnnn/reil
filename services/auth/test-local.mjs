// Run only against the development database, auth service and loopback Mailpit instance.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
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
    assert.equal((await signIn(code)).ok, false);
    assert.equal((await post('sign-out', {}, { cookie })).status, 200);
    assert.equal(await session(), null);
  }
});
