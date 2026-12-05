// -----------------------------------------------------------------------------
// Minimal client of the VIVOTEK camera HTTP CGI API, on the local network.
//
//   GET /cgi-bin/viewer/video.jpg              one JPEG frame
//   GET /cgi-bin/admin/getparam.cgi?name       reads a parameter (name='value')
//   GET /cgi-bin/admin/setparam.cgi?name=value writes a parameter
//
// The camera accepts HTTP basic or digest authentication (the "authentication"
// setting of the Home Assistant integration). Node's fetch implements neither
// digest nor timeouts, so both are handled here, with no dependency.
// -----------------------------------------------------------------------------

import { createHash, randomBytes } from 'node:crypto';

const REQUEST_TIMEOUT_MS = 10_000;

// Gladys refuses a camera image over 150 KB (SDK `publishCameraImage`).
export const MAX_IMAGE_BYTES = 150 * 1024;

export const AUTHENTICATION = { BASIC: 'basic', DIGEST: 'digest' };

const md5 = (text) => createHash('md5').update(text).digest('hex');

/** Base URL of the camera, or null while no address is configured. */
export function baseUrl(config) {
  const host = String(config.host ?? '').trim();
  if (!host) {
    return null;
  }
  return `http://${host}:${Number(config.port) || 80}`;
}

/** Parse a `WWW-Authenticate: Digest ...` header into its parameters. */
export function parseDigestChallenge(header) {
  const params = {};
  for (const match of header
    .replace(/^Digest\s+/i, '')
    .matchAll(/(\w+)=(?:"([^"]*)"|([^,\s]+))/g)) {
    params[match[1].toLowerCase()] = match[2] ?? match[3];
  }
  return params;
}

/** Build the `Authorization` header answering a digest challenge. */
export function digestAuthorization({ username, password, uri, challenge, cnonce }) {
  const { realm, nonce, opaque } = challenge;
  const qop = (challenge.qop ?? '')
    .split(',')
    .map((q) => q.trim())
    .includes('auth')
    ? 'auth'
    : '';
  const nc = '00000001';
  const ha1 = md5(`${username}:${realm}:${password}`);
  const ha2 = md5(`GET:${uri}`);
  const response = qop
    ? md5(`${ha1}:${nonce}:${nc}:${cnonce}:${qop}:${ha2}`)
    : md5(`${ha1}:${nonce}:${ha2}`);
  const parts = [
    `username="${username}"`,
    `realm="${realm}"`,
    `nonce="${nonce}"`,
    `uri="${uri}"`,
    `response="${response}"`,
  ];
  if (qop) {
    parts.push(`qop=${qop}`, `nc=${nc}`, `cnonce="${cnonce}"`);
  }
  if (opaque) {
    parts.push(`opaque="${opaque}"`);
  }
  return `Digest ${parts.join(', ')}`;
}

/** GET a path of the camera, authenticated; resolves the Response (ok). */
export async function request(config, path) {
  const base = baseUrl(config);
  if (!base) {
    throw new Error('No camera address configured');
  }
  const username = config.username ?? '';
  const password = config.password ?? '';
  const url = `${base}${path}`;
  const send = (headers = {}) =>
    fetch(url, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

  let response;
  if (config.authentication === AUTHENTICATION.BASIC) {
    const token = Buffer.from(`${username}:${password}`).toString('base64');
    response = await send({ Authorization: `Basic ${token}` });
  } else {
    response = await send();
    const header = response.headers?.get('www-authenticate') ?? '';
    if (response.status === 401 && /^Digest/i.test(header)) {
      response = await send({
        Authorization: digestAuthorization({
          username,
          password,
          uri: path,
          challenge: parseDigestChallenge(header),
          cnonce: randomBytes(8).toString('hex'),
        }),
      });
    }
  }
  if (response.status === 401) {
    throw new Error('Authentication refused by the camera (check user, password, method)');
  }
  if (!response.ok) {
    throw new Error(`The camera answered HTTP ${response.status}`);
  }
  return response;
}

/** Read one parameter, e.g. `system_info_modelname`. */
export async function getParam(config, name) {
  const text = await (await request(config, `/cgi-bin/admin/getparam.cgi?${name}`)).text();
  const match = text.match(new RegExp(`${name}='?([^'\\r\\n]*)'?`));
  return match ? match[1].trim() : '';
}

/** Write one parameter. The camera answers `OK` or an error text. */
export async function setParam(config, name, value) {
  const text = await (
    await request(config, `/cgi-bin/admin/setparam.cgi?${name}=${encodeURIComponent(value)}`)
  ).text();
  if (/error/i.test(text)) {
    throw new Error(`The camera refused ${name}: ${text.trim().slice(0, 100)}`);
  }
}

/** Capture one JPEG frame. Throws if it is over Gladys' 150 KB limit. */
export async function fetchSnapshot(config) {
  const resolution = String(config.snapshot_resolution ?? '').trim();
  const query = /^\d{2,4}x\d{2,4}$/.test(resolution) ? `?resolution=${resolution}` : '';
  const response = await request(config, `/cgi-bin/viewer/video.jpg${query}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0) {
    throw new Error('The camera returned an empty image');
  }
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(
      `Snapshot is ${Math.round(bytes.length / 1024)} KB, over the 150 KB limit: lower the snapshot resolution`,
    );
  }
  return bytes;
}
