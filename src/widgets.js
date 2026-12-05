// -----------------------------------------------------------------------------
// Dashboard widget `camera_status`: the latest snapshot, the camera state and
// two shortcuts. Contents are declarative (no HTML): see the SDK README.
// The snapshot bytes are served separately through `onWidgetGetImage`, under a
// key derived from the image itself (the core caches an image by key for one
// hour, so new bytes need a new key).
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';
import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { msg } from './i18n.js';
import { getIdentity, readMotionDetection, writeMotionDetection } from './devices/camera.js';
import * as vivotek from './vivotek.js';

const logger = createLogger({ name: 'widgets' });

export const CAMERA_STATUS_WIDGET = 'camera_status';
const ACTIONS = { TOGGLE_MOTION: 'toggle_motion', REFRESH: 'refresh' };

// Recent snapshots by image key, for onWidgetGetImage (only the last few).
const images = new Map();
const MAX_IMAGES = 4;

function rememberImage(bytes) {
  const key = `snap-${createHash('sha1').update(bytes).digest('hex').slice(0, 16)}`;
  images.set(key, bytes.toString('base64'));
  while (images.size > MAX_IMAGES) {
    images.delete(images.keys().next().value);
  }
  return key;
}

/** Raw base64 of a widget image, for `gladys.onWidgetGetImage`. */
export function getWidgetImage(imageKey) {
  const image = images.get(imageKey);
  if (!image) {
    throw new Error(`Unknown widget image ${imageKey}`);
  }
  return image;
}

export const WIDGETS = {
  [CAMERA_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${CAMERA_STATUS_WIDGET}`);
      const components = [];
      let motion;
      let reachable = true;
      try {
        const bytes = await vivotek.fetchSnapshot(config);
        components.push({
          type: 'image',
          key: rememberImage(bytes),
          alt: msg(
            'Camera snapshot',
            'Instantané de la caméra',
            'Kamera-Schnappschuss',
            'Instantánea de la cámara',
          ),
        });
        motion = await readMotionDetection(config);
      } catch (err) {
        logger.warn(`Widget: camera unreachable: ${err.message}`);
        reachable = false;
      }
      const model = getIdentity()?.model;
      components.push({
        type: 'status',
        items: [
          {
            label: msg('Connection', 'Connexion', 'Verbindung', 'Conexión'),
            icon: 'wifi',
            value: reachable
              ? msg('Online', 'En ligne', 'Online', 'En línea')
              : msg('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
            color: reachable ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
          },
          {
            label: msg(
              'Motion detection',
              'Détection de mouvement',
              'Bewegungserkennung',
              'Detección de movimiento',
            ),
            icon: 'activity',
            value:
              motion === undefined
                ? '-'
                : motion
                  ? msg('On', 'Activée', 'Ein', 'Activada')
                  : msg('Off', 'Désactivée', 'Aus', 'Desactivada'),
            color: motion ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
          },
          ...(model
            ? [
                {
                  label: msg('Model', 'Modèle', 'Modell', 'Modelo'),
                  icon: 'camera',
                  value: model,
                  color: WIDGET_COLORS.NEUTRAL,
                },
              ]
            : []),
        ],
      });
      if (reachable) {
        components.push({
          type: 'button',
          label: motion
            ? msg(
                'Disable motion detection',
                'Désactiver la détection',
                'Erkennung ausschalten',
                'Desactivar detección',
              )
            : msg(
                'Enable motion detection',
                'Activer la détection',
                'Erkennung einschalten',
                'Activar detección',
              ),
          icon: 'activity',
          style: 'secondary',
          // Params are declared here and sent back as-is: never user input.
          action: { key: ACTIONS.TOGGLE_MOTION, params: { enable: !motion } },
        });
      }
      components.push({
        type: 'button',
        label: msg(
          'Refresh the image',
          "Actualiser l'image",
          'Bild aktualisieren',
          'Actualizar la imagen',
        ),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // The snapshot ages: reload every minute.
      return { ttl_seconds: 60, components };
    },

    async action(gladys, { actionKey, params, config }) {
      logger.info(`onWidgetAction <- ${CAMERA_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.TOGGLE_MOTION) {
        const enable = params.enable === true;
        await writeMotionDetection(gladys, config, enable);
        return enable
          ? msg(
              'Motion detection enabled.',
              'Détection activée.',
              'Erkennung eingeschaltet.',
              'Detección activada.',
            )
          : msg(
              'Motion detection disabled.',
              'Détection désactivée.',
              'Erkennung ausgeschaltet.',
              'Detección desactivada.',
            );
      }
      if (actionKey === ACTIONS.REFRESH) {
        return msg(
          'Image refreshed.',
          'Image actualisée.',
          'Bild aktualisiert.',
          'Imagen actualizada.',
        );
      }
      // Throwing acks the action as failed: the message reaches the user.
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull every widget now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
