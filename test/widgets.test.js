import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { discoverCamera, resetState } from '../src/devices/camera.js';
import { CAMERA_STATUS_WIDGET, WIDGETS, getWidgetImage, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { installFakeCamera } from './helpers.js';

const config = normalizeConfig({
  host: '10.0.0.2',
  username: 'root',
  password: 'pw',
  authentication: 'basic',
});
const widget = WIDGETS[CAMERA_STATUS_WIDGET];
const getContent = (gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

let fake;
let gladys;
beforeEach(async () => {
  fake = installFakeCamera();
  gladys = createFakeGladys();
  resetState();
  await discoverCamera(config);
});
afterEach(() => fake.restore());

test('the content is valid and its image can be served', async () => {
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  const image = content.components.find((c) => c.type === 'image');
  assert.ok(image, 'the snapshot is shown');
  assert.ok(getWidgetImage(image.key).length > 0);
});

test('an unreachable camera still renders, offline and without image', async () => {
  fake.restore();
  fake = installFakeCamera({ offline: true });
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(
    content.components.some((c) => c.type === 'image'),
    false,
  );
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('the toggle button enables detection, then the refreshed content offers to disable it', async () => {
  const button = (await getContent(gladys)).components.find(
    (c) => c.action?.key === 'toggle_motion',
  );
  const toast = await widget.action(gladys, {
    actionKey: 'toggle_motion',
    params: button.action.params,
    config,
  });
  assert.ok(toast.en && toast.fr && toast.de && toast.es);
  assert.equal(fake.params.motion_c0_enable, '1');
  const next = (await getContent(gladys)).components.find((c) => c.action?.key === 'toggle_motion');
  assert.equal(next.action.params.enable, false);
});

test('every button action is handled and answers a short toast', async () => {
  for (const { action } of (await getContent(gladys)).components.filter(
    (c) => c.type === 'button',
  )) {
    const toast = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      config,
    });
    assert.ok(toast.en.length <= 200);
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, config }),
    /Unknown widget action/,
  );
});

test('an unknown image key is refused', () => {
  assert.throws(() => getWidgetImage('snap-nope'), /Unknown widget image/);
});

test('refreshWidgets nudges every widget', () => {
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
