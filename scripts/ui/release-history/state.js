import { getReleaseVersionKey } from '../../services/release-assets.js';

/**
 * Estat compartit de la secció «Versions antigues».
 * Només aquest fitxer modifica l'estat; la resta de mòduls el consulten
 * o el canvien a través de les funcions exportades.
 */
const state = {
  releases: [],              // versions antigues (sense l'última)
  selectedKeys: new Set(),   // versions marcades al filtre
  page: 1,
  isDropdownOpen: false
};

export function getState() {
  return state;
}

/** Substitueix la llista de versions i reinicia filtre, pàgina i desplegable. */
export function setReleases(olderReleases) {
  state.releases = olderReleases;
  state.selectedKeys.clear();
  state.page = 1;
  state.isDropdownOpen = false;
}

export function getFilteredReleases() {
  if (state.selectedKeys.size === 0) return state.releases;
  return state.releases.filter((release) => state.selectedKeys.has(getReleaseVersionKey(release)));
}

export function setVersionSelected(key, isSelected) {
  if (isSelected) state.selectedKeys.add(key);
  else state.selectedKeys.delete(key);
  state.page = 1;
}

export function clearSelectedVersions() {
  state.selectedKeys.clear();
  state.page = 1;
}

export function setPage(page) {
  state.page = page;
}

export function setDropdownOpen(isOpen) {
  state.isDropdownOpen = isOpen;
}

/** Text del botó del desplegable: «Totes les versions», les seleccionades o un recompte. */
export function getVersionSummaryText() {
  if (state.selectedKeys.size === 0) return 'Totes les versions';

  const labels = [];
  state.releases.forEach((release) => {
    const key = getReleaseVersionKey(release);
    if (state.selectedKeys.has(key)) labels.push(release.tag_name || release.name || key);
  });

  return labels.length <= 2 ? labels.join(', ') : `${labels.length} versions seleccionades`;
}
