import fs from 'node:fs';
import path from 'node:path';
import { paths } from '../../config/appConfig.js';
import { appVersion } from '../../version.js';
import { logger } from '../../core/logger.js';

/**
 * "What's new" for the users: the release notes written on GitHub
 * (Releases page of the repository in package.json → build.publish).
 *
 * Only published releases are shown (not drafts or pre-releases), and only
 * versions up to the one that is running, so notes for an update that is not
 * installed yet never appear. Results are kept in memory for a while so
 * GitHub is not asked on every page load.
 */

const CACHE_MS = 30 * 60 * 1000;
// While the running version has no notes yet (release not published), look again sooner.
const CACHE_MISSING_MS = 5 * 60 * 1000;
const MAX_RELEASES = 15;

function releaseRepository() {
  const pkg = JSON.parse(fs.readFileSync(path.join(paths.projectRoot, 'package.json'), 'utf8'));
  const publish = [pkg.build?.publish].flat().find((p) => p?.provider === 'github');
  return publish ? `${publish.owner}/${publish.repo}` : null;
}

const parseVersion = (v) =>
  String(v ?? '')
    .replace(/^v/i, '')
    .split(/[.-]/)
    .slice(0, 3)
    .map((n) => Number.parseInt(n, 10) || 0);

/** Negative when a < b, 0 when equal, positive when a > b ("v1.2.0" and "1.2.0" are the same). */
export function compareVersions(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** Published releases up to the running version, newest first. */
export function pickReleases(list, currentVersion) {
  return (Array.isArray(list) ? list : [])
    .filter((r) => r && !r.draft && !r.prerelease && /^v?\d+\.\d+\.\d+/.test(r.tag_name ?? ''))
    .map((r) => ({
      version: r.tag_name.replace(/^v/i, ''),
      title: r.name || r.tag_name,
      date: r.published_at,
      notes: String(r.body ?? '').trim(),
    }))
    .filter((r) => compareVersions(r.version, currentVersion) <= 0)
    .sort((a, b) => compareVersions(b.version, a.version))
    .slice(0, MAX_RELEASES);
}

let cache = null; // { at, releases }

export async function getReleaseNotes() {
  const hasCurrent = cache?.releases.some((r) => compareVersions(r.version, appVersion) === 0);
  if (cache && Date.now() - cache.at < (hasCurrent ? CACHE_MS : CACHE_MISSING_MS)) {
    return { version: appVersion, releases: cache.releases, available: true };
  }
  const repo = releaseRepository();
  if (!repo) return { version: appVersion, releases: [], available: false };
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'pos-release-notes' },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    cache = { at: Date.now(), releases: pickReleases(await response.json(), appVersion) };
    return { version: appVersion, releases: cache.releases, available: true };
  } catch (error) {
    // Offline is normal for the shop laptop: show what we had, or nothing.
    logger.info(`Release notes not loaded: ${error.message}`);
    return { version: appVersion, releases: cache?.releases ?? [], available: Boolean(cache) };
  }
}
