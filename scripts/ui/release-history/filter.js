import { escapeHtml } from '../../core/html.js';
import { getReleaseVersionKey } from '../../services/release-assets.js';
import { getState, getVersionSummaryText } from './state.js';

/**
 * Filtre de versions (desplegable amb caselles).
 * El DOM es crea una sola vegada (renderFilter) i després només s'actualitza
 * al lloc (updateFilterUI), així no es perd el focus ni el scroll del menú.
 */

export function renderFilter() {
  const container = document.getElementById('old-releases-filter');
  if (!container) return;

  const { releases } = getState();
  if (releases.length === 0) {
    container.innerHTML = '';
    return;
  }

  const optionsHtml = releases.map((release) => {
    const key = getReleaseVersionKey(release);
    const label = release.tag_name || release.name || key;
    return `
      <label class="multiselect-option">
        <input type="checkbox" class="multiselect-checkbox" data-version-key="${encodeURIComponent(key)}" />
        <span>${escapeHtml(label)}</span>
      </label>
    `;
  }).join('');

  container.innerHTML = `
    <span class="version-filter-label" id="version-filter-label">Filtra per versió:</span>
    <div class="version-filter-controls">
      <div class="multiselect-dropdown" id="version-multiselect">
        <button type="button" id="version-multiselect-toggle" class="multiselect-toggle"
                aria-haspopup="true" aria-expanded="false"
                aria-labelledby="version-filter-label version-multiselect-toggle">
          <span class="multiselect-summary"></span>
          <span class="multiselect-arrow" aria-hidden="true">▾</span>
        </button>
        <div class="multiselect-menu" role="group" aria-label="Selecciona versions">
          ${optionsHtml}
        </div>
      </div>
      <button type="button" class="version-filter-clear" id="clear-version-filter" hidden></button>
    </div>
  `;

  updateFilterUI();
}

/** Sincronitza el desplegable amb l'estat (obert/tancat, caselles, resum i botó «Neteja»). */
export function updateFilterUI() {
  const dropdown = document.getElementById('version-multiselect');
  if (!dropdown) return;

  const { isDropdownOpen, selectedKeys } = getState();

  dropdown.classList.toggle('open', isDropdownOpen);
  dropdown.querySelector('.multiselect-toggle').setAttribute('aria-expanded', String(isDropdownOpen));
  dropdown.querySelector('.multiselect-summary').textContent = getVersionSummaryText();

  dropdown.querySelectorAll('.multiselect-checkbox').forEach((checkbox) => {
    const key = decodeURIComponent(checkbox.dataset.versionKey || '');
    const isSelected = selectedKeys.has(key);
    checkbox.checked = isSelected;
    checkbox.closest('.multiselect-option').classList.toggle('selected', isSelected);
  });

  const clearButton = document.getElementById('clear-version-filter');
  if (clearButton) {
    clearButton.hidden = selectedKeys.size === 0;
    clearButton.textContent = `Neteja (${selectedKeys.size})`;
  }
}
