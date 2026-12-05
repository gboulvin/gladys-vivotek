// -----------------------------------------------------------------------------
// Device type: VIVOTEK IP camera.
//
// Two features:
//   - `image` (camera/image): the snapshot. Images travel through the SDK's
//     dedicated camera channel (never publishState): pushed every minute with
//     `publishCameraImage`, and pulled fresh with `onGetImage` (live view).
//     The continuous video stream is out of scope of the SDK channel: the RTSP
//     address (rtsp://<host>:554/live.sdp) can be opened in any player.
//   - `motion-detection` (switch/binary): enables the camera's own motion
//     detection (parameter motion_c0_enable), read on every poll.
//
// The external id is built from the camera serial number, read on discovery:
// stable even if the camera changes IP address.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { msg } from '../i18n.js';
import * as vivotek from '../vivotek.js';

const DEVICE_TYPE = 'camera';
const FEATURE = { IMAGE: 'image', MOTION: 'motion-detection' };

export const CAMERA_ONLINE_TRIGGER = 'camera_online';
export const CAMERA_OFFLINE_TRIGGER = 'camera_offline';

// One snapshot per minute: far under the 12 images/minute/device limit.
const SNAPSHOT_INTERVAL_MS = 60_000;

const logger = createLogger({ name: DEVICE_TYPE });

// What discovery learned about the camera (null until it was reached once).
let identity = null;
// Last known reachability, to fire a trigger only on a change.
let online;

export function getIdentity() {
  return identity;
}

/** Reset the module state (tests). */
export function resetState() {
  identity = null;
  online = undefined;
}

/** Read the serial number and model: needed to build the external id. */
export async function discoverCamera(config) {
  const serial = await vivotek.getParam(config, 'system_info_serialnumber');
  if (!serial) {
    throw new Error('The camera did not report a serial number');
  }
  const model = await vivotek.getParam(config, 'system_info_modelname').catch(() => '');
  identity = { serial, model };
  return identity;
}

/** Capture a frame as the SDK image string. */
export async function captureSnapshot(config) {
  const bytes = await vivotek.fetchSnapshot(config);
  return `image/jpg;base64,${bytes.toString('base64')}`;
}

export async function readMotionDetection(config) {
  return (await vivotek.getParam(config, 'motion_c0_enable')) === '1';
}

export async function writeMotionDetection(gladys, config, enabled) {
  await vivotek.setParam(config, 'motion_c0_enable', enabled ? '1' : '0');
  if (identity) {
    await gladys.publishState(
      gladys.externalIds(DEVICE_TYPE, identity.serial).feature(FEATURE.MOTION),
      enabled ? 1 : 0,
    );
  }
}

// Fire online/offline on a change only; the very first read fires nothing.
async function trackReachability(gladys, nowOnline) {
  const changed = online !== undefined && online !== nowOnline;
  online = nowOnline;
  if (changed && identity) {
    await gladys.publishSceneEvent(nowOnline ? CAMERA_ONLINE_TRIGGER : CAMERA_OFFLINE_TRIGGER, {
      device: gladys.externalIds(DEVICE_TYPE, identity.serial).device,
      model: identity.model,
    });
  }
}

export function isOnline() {
  return online;
}

export const camera = {
  key: DEVICE_TYPE,
  sceneTriggers: [CAMERA_ONLINE_TRIGGER, CAMERA_OFFLINE_TRIGGER],

  deviceExternalId(gladys) {
    return identity ? gladys.externalIds(DEVICE_TYPE, identity.serial).device : null;
  },

  // Throws while the camera was never reached: there is nothing to publish.
  buildDevice(gladys) {
    if (!identity) {
      throw new Error('Camera not discovered yet');
    }
    const ids = gladys.externalIds(DEVICE_TYPE, identity.serial);
    return {
      name: identity.model ? `VIVOTEK ${identity.model}` : 'VIVOTEK camera',
      external_id: ids.device,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Image',
          external_id: ids.feature(FEATURE.IMAGE),
          category: DEVICE_FEATURE_CATEGORIES.CAMERA,
          type: DEVICE_FEATURE_TYPES.CAMERA.IMAGE,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: false,
        },
        {
          name: 'Motion detection',
          external_id: ids.feature(FEATURE.MOTION),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        },
      ],
    };
  },

  async onGetImage(gladys, { config }) {
    logger.info('onGetImage -> capturing a fresh frame');
    return captureSnapshot(config);
  },

  async onSetValue(gladys, { feature, value, config }) {
    if (
      feature.external_id !==
      gladys.externalIds(DEVICE_TYPE, identity.serial).feature(FEATURE.MOTION)
    ) {
      throw new Error(`Feature ${feature.external_id} is read-only`);
    }
    await writeMotionDetection(gladys, config, value === 1);
  },

  // Poll: motion detection state, and reachability of the camera.
  async onPoll(gladys, config) {
    if (!identity) {
      return;
    }
    const ids = gladys.externalIds(DEVICE_TYPE, identity.serial);
    try {
      const enabled = await readMotionDetection(config);
      await gladys.publishState(ids.feature(FEATURE.MOTION), enabled ? 1 : 0);
      await trackReachability(gladys, true);
    } catch (err) {
      logger.warn(`Camera unreachable: ${err.message}`);
      await trackReachability(gladys, false);
    }
  },

  // PUSH path: periodic snapshot, so the dashboard image stays fresh.
  startPush(gladys, config) {
    const interval = setInterval(async () => {
      if (!identity || !vivotek.baseUrl(config)) {
        return;
      }
      try {
        const image = await captureSnapshot(config);
        await gladys.publishCameraImage(
          gladys.externalIds(DEVICE_TYPE, identity.serial).device,
          image,
        );
      } catch (err) {
        logger.error(`Snapshot publication failed: ${err.message}`);
      }
    }, SNAPSHOT_INTERVAL_MS);
    return () => clearInterval(interval);
  },

  actions: {
    // Button of the Configuration screen: reach the camera and say who it is.
    async test_connection(gladys, { config }) {
      if (!vivotek.baseUrl(config)) {
        return msg(
          'Enter the camera address first, then save.',
          "Saisissez d'abord l'adresse de la caméra, puis enregistrez.",
          'Geben Sie zuerst die Kameraadresse ein und speichern Sie.',
          'Introduzca primero la dirección de la cámara y guarde.',
        );
      }
      try {
        const { model } = await discoverCamera(config);
        await captureSnapshot(config);
        return msg(
          `Connected to the camera${model ? ` ${model}` : ''}.`,
          `Connecté à la caméra${model ? ` ${model}` : ''}.`,
          `Mit der Kamera${model ? ` ${model}` : ''} verbunden.`,
          `Conectado a la cámara${model ? ` ${model}` : ''}.`,
        );
      } catch (err) {
        return msg(
          `Connection failed: ${err.message}`,
          `Échec de la connexion : ${err.message}`,
          `Verbindung fehlgeschlagen: ${err.message}`,
          `Error de conexión: ${err.message}`,
        );
      }
    },
  },
};
