import { RELEASES_API, RELEASES_CACHE_KEY } from '../config.js';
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

/** Còpia de reserva: només s'usa si GitHub no respon (sense xarxa o límit de peticions). */
function readBackup() {
  try {
    const raw = sessionStorage.getItem(RELEASES_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    if (!cached || !Array.isArray(cached.data)) return null;
    return cached.data;
  } catch (_) {
    return null;
  }
}

function writeBackup(data) {
  try {
    sessionStorage.setItem(RELEASES_CACHE_KEY, JSON.stringify({ t: Date.now(), data }));
  } catch (_) {
    // Si el navegador no permet sessionStorage, la web funciona igual (sense memòria cau)
  }
}

async function fetchFromGitHub() {
  // cache: 'no-cache' obliga el navegador a preguntar a GitHub cada vegada (petició condicional
  // amb ETag). Si no hi ha canvis, GitHub respon 304 i no compta contra el límit de peticions.
  const response = await fetch(RELEASES_API, {
    cache: 'no-cache',
    headers: { Accept: 'application/vnd.github+json' }
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error('Format inesperat');
  return list.filter((release) => !release.draft).map(slimRelease);
}

/**
 * Consulta sempre GitHub (així una release nova apareix en refrescar la pàgina).
 * Retorna les releases ordenades de més nova a més antiga (incloses les pre-release).
 *  - Array amb versions: tot correcte.
 *  - Array buit: encara no hi ha cap versió publicada.
 *  - null: no s'han pogut obtenir (sense xarxa, límit de l'API de GitHub...).
 */
export async function getReleases() {
  let releases;

  try {
    releases = await fetchFromGitHub();
    writeBackup(releases);
  } catch (_) {
    // Si GitHub limita les peticions o no hi ha xarxa, s'usa l'última còpia guardada
    releases = readBackup();
  }

  if (!releases) return null;
  return [...releases].sort((a, b) => getReleaseTimestamp(b) - getReleaseTimestamp(a));
}
