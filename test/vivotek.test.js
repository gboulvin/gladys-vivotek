import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  digestAuthorization,
  fetchSnapshot,
  getParam,
  parseDigestChallenge,
  setParam,
} from '../src/vivotek.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeCamera, md5, JPEG } from './helpers.js';

let fake;
afterEach(() => fake?.restore());

const basic = normalizeConfig({
  host: '10.0.0.2',
  username: 'root',
  password: 'pw',
  authentication: 'basic',
});
const digest = { ...basic, authentication: 'digest' };

test('parseDigestChallenge reads quoted and bare parameters', () => {
  assert.deepEqual(
    parseDigestChallenge('Digest realm="cam", nonce="abc", qop="auth", algorithm=MD5'),
    {
      realm: 'cam',
      nonce: 'abc',
      qop: 'auth',
      algorithm: 'MD5',
    },
  );
});

test('digestAuthorization follows RFC 2617 (qop=auth)', () => {
  const header = digestAuthorization({
    username: 'u',
    password: 'p',
    uri: '/x',
    challenge: { realm: 'r', nonce: 'n', qop: 'auth' },
    cnonce: 'c',
  });
  const expected = md5(`${md5('u:r:p')}:n:00000001:c:auth:${md5('GET:/x')}`);
  assert.ok(header.includes(`response="${expected}"`));
});

test('basic authentication fetches a snapshot', async () => {
  fake = installFakeCamera();
  assert.deepEqual(await fetchSnapshot(basic), JPEG);
  assert.match(fake.calls[0], /video\.jpg\?resolution=640x480/);
});

test('digest authentication answers the challenge', async () => {
  fake = installFakeCamera({ digest: true });
  assert.deepEqual(await fetchSnapshot(digest), JPEG);
  assert.match(fake.lastAuthorization, /^Digest username="root"/);
});

test('a refused login is reported', async () => {
  fake = installFakeCamera();
  await assert.rejects(fetchSnapshot({ ...basic, password: 'wrong' }), /Authentication refused/);
});

test('an image over 150 KB is refused with a hint', async () => {
  fake = installFakeCamera({ jpeg: Buffer.alloc(151 * 1024) });
  await assert.rejects(fetchSnapshot(basic), /lower the snapshot resolution/);
});

test('an invalid resolution is not sent to the camera', async () => {
  fake = installFakeCamera();
  await fetchSnapshot({ ...basic, snapshot_resolution: 'big' });
  assert.equal(fake.calls[0], '/cgi-bin/viewer/video.jpg');
});

test('getParam and setParam round-trip a parameter', async () => {
  fake = installFakeCamera();
  assert.equal(await getParam(basic, 'system_info_modelname'), 'IB9365');
  await setParam(basic, 'motion_c0_enable', '1');
  assert.equal(await getParam(basic, 'motion_c0_enable'), '1');
});

test('no address configured is an error', async () => {
  await assert.rejects(fetchSnapshot(normalizeConfig()), /No camera address/);
});
