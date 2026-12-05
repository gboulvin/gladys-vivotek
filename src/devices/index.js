// -----------------------------------------------------------------------------
// Device registry: one blueprint per device type (here the VIVOTEK camera).
// A blueprint exposes key, deviceExternalId(gladys), buildDevice(gladys, config)
// and optionally onPoll, onSetValue, onGetImage, startPush, actions and
// sceneTriggers (keys of the manifest `scene_triggers` it fires).
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { camera } from './camera.js';

export const DEVICE_BLUEPRINTS = [camera];

// Every scene trigger key the devices fire: each must be declared in the
// manifest `scene_triggers`, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Discovery payload: the devices that could be reached (none before the camera is). */
export function buildDiscoveredDevices(gladys) {
  return DEVICE_BLUEPRINTS.filter((bp) => bp.deviceExternalId(gladys) !== null).map((bp) =>
    bp.buildDevice(gladys),
  );
}

/** Find the blueprint owning a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher: route the poll to the owner blueprint at the
 * refresh interval of the config (`poll_frequency`, seconds; Gladys polls at
 * most once a minute, slower intervals skip polls). Resolves `true` when the
 * device was read. A read that throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
