import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({
    host: ' 192.168.1.50 ',
    port: '8080',
    authentication: 'basic',
    poll_frequency: '600',
  });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 8080);
  assert.equal(config.authentication, 'basic');
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to digest for an unknown authentication', () => {
  assert.equal(normalizeConfig({ authentication: 'nope' }).authentication, 'digest');
});

test('normalizeConfig falls back to port 80 for an invalid port', () => {
  assert.equal(normalizeConfig({ port: 'abc' }).port, 80);
});
