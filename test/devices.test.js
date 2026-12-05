import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { camera, discoverCamera, resetState } from '../src/devices/camera.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeCamera } from './helpers.js';

const config = normalizeConfig({
  host: '10.0.0.2',
  username: 'root',
  password: 'pw',
  authentication: 'basic',
});
let fake;
let gladys;

beforeEach(async () => {
  fake = installFakeCamera();
  gladys = createFakeGladys();
  resetState();
  await discoverCamera(config);
});
afterEach(() => fake.restore());

test('nothing is published until the camera was discovered', () => {
  resetState();
  assert.deepEqual(buildDiscoveredDevices(gladys), []);
});

test('Gladys accepts the discovery payload, id built from the serial number', async () => {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, gladys.externalIds('camera', '0002D1AABBCC').device);
  assert.equal(device.name, 'VIVOTEK IB9365');
});

test('every feature carries the columns Gladys needs', () => {
  for (const feature of buildDiscoveredDevices(gladys)[0].features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} misses ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('findBlueprintByDevice routes an external_id to the camera', () => {
  const device = buildDiscoveredDevices(gladys)[0];
  assert.equal(findBlueprintByDevice(gladys, device), camera);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
  assert.equal(DEVICE_BLUEPRINTS.length, 1);
});

test('onGetImage resolves a base64 JPEG', async () => {
  assert.match(await camera.onGetImage(gladys, { config }), /^image\/jpg;base64,/);
});

test('onSetValue switches motion detection on the camera and publishes the state', async () => {
  const device = buildDiscoveredDevices(gladys)[0];
  const feature = device.features[1];
  await camera.onSetValue(gladys, { device, feature, value: 1, config });
  assert.equal(fake.params.motion_c0_enable, '1');
  assert.equal(gladys.fake.states.at(-1).state, 1);
});

test('the read-only image feature refuses a command', async () => {
  const device = buildDiscoveredDevices(gladys)[0];
  await assert.rejects(
    camera.onSetValue(gladys, { device, feature: device.features[0], value: 1, config }),
    /read-only/,
  );
});

test('onPoll publishes motion detection, and fires triggers on reachability changes only', async () => {
  fake.params.motion_c0_enable = '1';
  await camera.onPoll(gladys, config);
  assert.equal(gladys.fake.states.at(-1).state, 1);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read fires nothing');

  fake.restore();
  fake = installFakeCamera({ offline: true });
  await camera.onPoll(gladys, config);
  await camera.onPoll(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    ['camera_offline'],
    'one event for the change, none while it stays offline',
  );
  assert.equal(gladys.fake.sceneEvents[0].data.model, 'IB9365');

  fake.restore();
  fake = installFakeCamera();
  await camera.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.at(-1).key, 'camera_online');
});

test('the snapshot loop publishes an image every minute', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const stop = camera.startPush(gladys, config);
  try {
    t.mock.timers.tick(60_000);
    for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setImmediate(resolve));
    assert.equal(gladys.fake.cameraImages.length, 1);
    assert.match(gladys.fake.cameraImages[0].image, /^image\/jpg;base64,/);
  } finally {
    stop();
  }
});

test('the poller reads at the configured interval and skips in between', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const device = buildDiscoveredDevices(gladys)[0];
  const poll = createPoller();
  const slow = { ...config, poll_frequency: 300 };
  assert.equal(await poll(gladys, device, slow), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, slow), false);
  t.mock.timers.tick(250_000);
  assert.equal(await poll(gladys, device, slow), true);
});

test('the test_connection action reports success, failure and a missing address', async () => {
  const ok = await camera.actions.test_connection(gladys, { config });
  assert.match(ok.en, /IB9365/);
  fake.restore();
  fake = installFakeCamera({ offline: true });
  const ko = await camera.actions.test_connection(gladys, { config });
  assert.match(ko.fr, /Échec/);
  const none = await camera.actions.test_connection(gladys, { config: normalizeConfig() });
  assert.ok(none.de && none.es);
});
