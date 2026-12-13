/**
 * Funcions pures per interpretar les dades d'una release de GitHub:
 * fitxers de cada plataforma, dates i identificadors de versió.
 */

/** Troba els fitxers de cada plataforma dins d'una release. */
export function pickAssets(assets) {
  const list = Array.isArray(assets) ? assets : [];
  const nameOf = (asset) => String(asset.name || '').toLowerCase();

  return {
    win: list.find((a) => nameOf(a).endsWith('.exe')),
    arm: list.find((a) => {
      const n = nameOf(a);
      return n.endsWith('.zip') && (n.includes('applesilicon') || n.includes('arm64') || n.includes('m1'));
    }),
    intel: list.find((a) => {
      const n = nameOf(a);
      return n.endsWith('.zip') && (n.includes('intel') || n.includes('x86'));
    }),
    // Si només hi ha un .zip genèric de macOS
    generic: list.find((a) => nameOf(a).endsWith('.zip'))
  };
}

export function formatReleaseDate(release) {
  const rawDate = release.published_at || release.created_at;
  return rawDate
    ? new Date(rawDate).toLocaleDateString('ca-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '';
}

export function getReleaseTimestamp(release) {
  const rawDate = release.published_at || release.created_at;
  const timestamp = rawDate ? Date.parse(rawDate) : 0;
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

/** Identificador estable d'una versió (s'usa al filtre de versions antigues). */
export function getReleaseVersionKey(release) {
  return String(release.tag_name || release.name || release.id || '');
}
