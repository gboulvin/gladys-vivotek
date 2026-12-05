// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Handlers receive the
// RESOLVED fields and return the declared scalar `outputs`. Throwing fails this
// action only. The triggers (camera_online / camera_offline) are fired by the
// camera device (src/devices/camera.js).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getIdentity, writeMotionDetection } from './devices/camera.js';
import { fetchSnapshot } from './vivotek.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Take a fresh snapshot, and publish it on the camera channel so the
  // dashboard and the chat see it.
  async take_snapshot(gladys, { config }) {
    logger.info('Scene action take_snapshot');
    const bytes = await fetchSnapshot(config);
    const identity = getIdentity();
    if (identity) {
      await gladys.publishCameraImage(
        gladys.externalIds('camera', identity.serial).device,
        `image/jpg;base64,${bytes.toString('base64')}`,
      );
    }
    return { captured: true, size_kb: Math.round(bytes.length / 1024) };
  },

  async set_motion_detection(gladys, { fields, config }) {
    const enabled = fields.enabled === true || fields.enabled === 'true' || fields.enabled === 1;
    logger.info(`Scene action set_motion_detection <- ${enabled}`);
    await writeMotionDetection(gladys, config, enabled);
    return { enabled };
  },
};
