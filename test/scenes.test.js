import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { discoverCamera, resetState } from '../src/devices/camera.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeCamera } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({
  host: '10.0.0.2',
  username: 'root',
  password: 'pw',
  authentication: 'basic',
});
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

let fake;
let gladys;
beforeEach(async () => {
  fake = installFakeCamera();
  gladys = createFakeGladys();
  resetState();
  await discoverCamera(config);
});
afterEach(() => fake.restore());

test('take_snapshot captures, publishes the image and returns declared outputs', async () => {
  const outputs = await SCENE_ACTIONS.take_snapshot(gladys, { fields: {}, config });
  assert.equal(outputs.captured, true);
  assert.equal(gladys.fake.cameraImages.length, 1);
  for (const key of Object.keys(outputs)) assert.ok(outputsOf('take_snapshot').includes(key));
});

test('take_snapshot fails the action when the camera is unreachable', async () => {
  fake.restore();
  fake = installFakeCamera({ offline: true });
  await assert.rejects(SCENE_ACTIONS.take_snapshot(gladys, { fields: {}, config }));
});

test('set_motion_detection writes the camera parameter and returns the declared output', async () => {
  const outputs = await SCENE_ACTIONS.set_motion_detection(gladys, {
    fields: { enabled: true },
    config,
  });
  assert.deepEqual(outputs, { enabled: true });
  assert.equal(fake.params.motion_c0_enable, '1');
  await SCENE_ACTIONS.set_motion_detection(gladys, { fields: { enabled: false }, config });
  assert.equal(fake.params.motion_c0_enable, '0');
  for (const key of Object.keys(outputs))
    assert.ok(outputsOf('set_motion_detection').includes(key));
});

test('trigger data only carries declared keys', async () => {
  const { camera } = await import('../src/devices/camera.js');
  await camera.onPoll(gladys, config);
  fake.restore();
  fake = installFakeCamera({ offline: true });
  await camera.onPoll(gladys, config);
  const [{ key, data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${k} would be dropped`);
});
