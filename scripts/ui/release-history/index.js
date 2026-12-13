import { getReleaseVersionKey } from '../../services/release-assets.js';
import { renderFilter, updateFilterUI } from './filter.js';
import { renderList } from './list.js';
import {
  clearSelectedVersions,
  getState,
  setDropdownOpen,
  setPage,
  setReleases,
  setVersionSelected
} from './state.js';

/**
 * Pestanya «Versions antigues» (filtre + llistat + paginació).
 * Punt d'entrada del mòdul: la resta de fitxers d'aquesta carpeta són interns.
 */

function toggleDropdown(isOpen) {
  setDropdownOpen(isOpen);
  updateFilterUI();
}

function refreshAfterFilterChange() {
  updateFilterUI();
  renderList();
}

/** Enllaça els esdeveniments (una sola vegada: el contingut es redibuixa però els contenidors no). */
export function initReleaseHistory() {
  const filterContainer = document.getElementById('old-releases-filter');
  const paginationContainer = document.getElementById('old-releases-pagination');

  if (filterContainer) {
    filterContainer.addEventListener('click', (event) => {
      if (event.target.closest('#clear-version-filter')) {
        clearSelectedVersions();
        refreshAfterFilterChange();
        return;
      }
      if (event.target.closest('#version-multiselect-toggle')) {
        toggleDropdown(!getState().isDropdownOpen);
      }
    });

    filterContainer.addEventListener('change', (event) => {
      const checkbox = event.target.closest('.multiselect-checkbox');
      if (!checkbox) return;
      const key = decodeURIComponent(checkbox.dataset.versionKey || '');
      setVersionSelected(key, checkbox.checked);
      refreshAfterFilterChange();
    });
  }

  // Tancar el desplegable amb un clic fora o amb Esc
  document.addEventListener('click', (event) => {
    if (getState().isDropdownOpen && !event.target.closest('#version-multiselect')) {
      toggleDropdown(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && getState().isDropdownOpen) {
      toggleDropdown(false);
      const toggle = document.getElementById('version-multiselect-toggle');
      if (toggle) toggle.focus();
    }
  });

  if (paginationContainer) {
    paginationContainer.addEventListener('click', (event) => {
      const button = event.target.closest('.page-btn');
      if (!button || button.disabled) return;

      const targetPage = Number(button.dataset.page);
      if (Number.isNaN(targetPage) || targetPage < 1) return;

      setPage(targetPage);
      renderList();
      const filterEl = document.getElementById('old-releases-filter');
      if (filterEl) filterEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }
}

/**
 * Mostra les versions antigues: totes menys l'última (currentRelease).
 * `releases` ha d'arribar ordenat de més nova a més antiga.
 */
export function showReleaseHistory(releases, currentRelease) {
  const currentKey = currentRelease ? getReleaseVersionKey(currentRelease) : null;
  const currentId = currentRelease && currentRelease.id != null ? currentRelease.id : null;

  const older = releases.filter((release) => {
    if (currentId != null && release.id === currentId) return false;
    if (currentId == null && currentKey && getReleaseVersionKey(release) === currentKey) return false;
    return true;
  });

  setReleases(older);
  renderFilter();
  renderList();
}

/** No s'ha pogut consultar GitHub. */
export function showReleaseHistoryError() {
  const container = document.getElementById('old-releases-list');
  if (container) {
    container.innerHTML = '<p class="old-releases-empty">No s\'han pogut carregar les versions anteriors.</p>';
  }
}
