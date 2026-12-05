// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 80,
  username: 'root',
  password: '',
  authentication: 'digest', // 'digest' | 'basic'
  snapshot_resolution: '640x480', // keeps a JPEG under Gladys' 150 KB limit
  // Seconds between two reads of the camera. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls.
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host).trim(),
    port: Number(raw.port ?? DEFAULT_CONFIG.port) || DEFAULT_CONFIG.port,
    username: String(raw.username ?? DEFAULT_CONFIG.username),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    authentication: raw.authentication === 'basic' ? 'basic' : 'digest',
    snapshot_resolution: String(raw.snapshot_resolution ?? DEFAULT_CONFIG.snapshot_resolution),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
