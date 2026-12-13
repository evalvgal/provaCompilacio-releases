import {
  RELEASES_API,
  RELEASES_CACHE_KEY,
  RELEASES_CACHE_TTL_MS
} from '../config.js';
import { getReleaseTimestamp } from './release-assets.js';

/** Es queda només amb les dades que necessita la web (la memòria cau pesa menys). */
function slimRelease(release) {
  return {
    id: release.id,
    tag_name: release.tag_name,
    name: release.name,
    published_at: release.published_at,
    created_at: release.created_at,
    html_url: release.html_url,
    assets: Array.isArray(release.assets)
      ? release.assets.map((a) => ({ name: a.name, browser_download_url: a.browser_download_url }))
      : []
  };
}

function readCache({ ignoreAge }) {
  try {
    const raw = sessionStorage.getItem(RELEASES_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (!cached || !Array.isArray(cached.data)) return null;
    if (!ignoreAge && Date.now() - cached.t > RELEASES_CACHE_TTL_MS) return null;
    return cached.data;
  } catch (_) {
    return null;
  }
}

function writeCache(data) {
  try {
    sessionStorage.setItem(RELEASES_CACHE_KEY, JSON.stringify({ t: Date.now(), data }));
  } catch (_) {
    // Si el navegador no permet sessionStorage, la web funciona igual (sense memòria cau)
  }
}

async function fetchFromGitHub() {
  const response = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error('Format inesperat');
  return list.filter((release) => !release.draft).map(slimRelease);
}

/**
 * Retorna les releases ordenades de més nova a més antiga (incloses les pre-release).
 *  - Array amb versions: tot correcte.
 *  - Array buit: encara no hi ha cap versió publicada.
 *  - null: no s'han pogut obtenir (sense xarxa, límit de l'API de GitHub...).
 */
export async function getReleases() {
  let releases = readCache({ ignoreAge: false });

  if (!releases) {
    try {
      releases = await fetchFromGitHub();
      writeCache(releases);
    } catch (_) {
      // Si GitHub limita les peticions o no hi ha xarxa, s'usa l'última còpia guardada
      releases = readCache({ ignoreAge: true });
    }
  }

  if (!releases) return null;
  return [...releases].sort((a, b) => getReleaseTimestamp(b) - getReleaseTimestamp(a));
}
