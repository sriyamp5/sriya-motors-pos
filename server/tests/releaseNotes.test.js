/** "What's new": which GitHub releases are shown for the running version. Run with: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareVersions, pickReleases } from '../modules/system/releaseNotes.js';

test('versions compare as numbers, with or without "v"', () => {
  assert.ok(compareVersions('1.0.10', '1.0.9') > 0);
  assert.ok(compareVersions('v1.1.0', '1.0.12') > 0);
  assert.equal(compareVersions('v1.0.2', '1.0.2'), 0);
  assert.ok(compareVersions('1.0.1', '2.0.0') < 0);
});

test('only published releases up to the running version, newest first', () => {
  const release = (tag, extra = {}) => ({
    tag_name: tag,
    name: tag,
    body: `notes ${tag}`,
    published_at: '2026-12-01T00:00:00Z',
    ...extra,
  });
  const list = [
    release('v1.0.1'),
    release('v1.0.3'), // newer than the running version: not installed yet
    release('v1.0.2'),
    release('v1.0.2-beta', { prerelease: true }),
    release('v1.1.0', { draft: true }),
    release('latest'), // not a version tag
  ];
  const picked = pickReleases(list, '1.0.2');
  assert.deepEqual(
    picked.map((r) => r.version),
    ['1.0.2', '1.0.1'],
  );
  assert.equal(picked[0].notes, 'notes v1.0.2');
  assert.deepEqual(pickReleases(null, '1.0.0'), []);
});
