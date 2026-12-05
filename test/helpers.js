// Fake VIVOTEK camera: replaces fetch, no network. Not a test file (node --test
// only runs files named *.test.js in test/).
import { createHash } from 'node:crypto';

export const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEAYABgAAD/2w==', 'base64');

/**
 * Install a fake camera on globalThis.fetch.
 * @returns {{ calls: string[], params: Record<string,string>, restore: () => void }}
 */
export function installFakeCamera({ digest = false, offline = false, jpeg = JPEG } = {}) {
  const real = globalThis.fetch;
  const camera = {
    calls: [],
    params: {
      system_info_serialnumber: '0002D1AABBCC',
      system_info_modelname: 'IB9365',
      motion_c0_enable: '0',
    },
    restore: () => {
      globalThis.fetch = real;
    },
  };
  globalThis.fetch = async (url, { headers = {} } = {}) => {
    if (offline) throw new Error('connect ECONNREFUSED');
    const { pathname, search } = new URL(url);
    const uri = pathname + search;
    camera.calls.push(uri);
    if (digest) {
      const auth = headers.Authorization ?? '';
      if (!auth.startsWith('Digest ')) {
        return new Response('', {
          status: 401,
          headers: { 'WWW-Authenticate': 'Digest realm="cam", nonce="abc", qop="auth"' },
        });
      }
      camera.lastAuthorization = auth;
    } else if (headers.Authorization !== `Basic ${Buffer.from('root:pw').toString('base64')}`) {
      return new Response('', { status: 401 });
    }
    if (pathname.endsWith('video.jpg')) return new Response(jpeg);
    if (pathname.endsWith('getparam.cgi')) {
      const name = search.slice(1);
      return new Response(`${name}='${camera.params[name] ?? ''}'\r\n`);
    }
    if (pathname.endsWith('setparam.cgi')) {
      const [name, value] = search.slice(1).split('=');
      camera.params[name] = decodeURIComponent(value);
      return new Response('OK');
    }
    return new Response('', { status: 404 });
  };
  return camera;
}

export const md5 = (text) => createHash('md5').update(text).digest('hex');
