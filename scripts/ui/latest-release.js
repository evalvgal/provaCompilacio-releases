import { RELEASES_PAGE } from '../config.js';
import { escapeHtml } from '../core/html.js';
import { formatReleaseDate, pickAssets } from '../services/release-assets.js';

/**
 * Última versió: etiqueta de la capçalera i botons de descàrrega
 * (Windows, macOS Apple Silicon i macOS Intel).
 */

function getElements() {
  return {
    label: document.getElementById('version-label'),
    windows: { button: document.getElementById('btn-windows'), caption: document.getElementById('sub-win') },
    macArm: { button: document.getElementById('btn-mac-arm'), caption: document.getElementById('sub-mac-arm') },
    macIntel: { button: document.getElementById('btn-mac-intel'), caption: document.getElementById('sub-mac-intel') }
  };
}

function pointButtonToAsset({ button, caption }, asset) {
  if (!asset) return;
  button.href = asset.browser_download_url;
  caption.textContent = asset.name;
}

export function renderLatestRelease(release) {
  const el = getElements();
  const tag = escapeHtml(release.tag_name || release.name || '');
  const date = formatReleaseDate(release);

  el.label.innerHTML = date
    ? `<span class="version-text"><span class="version-main">Última versió disponible: ${tag}</span><span class="version-date">Publicada el ${escapeHtml(date)}</span></span>`
    : `<span class="version-text"><span class="version-main">Última versió disponible: ${tag}</span></span>`;

  const { win, arm, intel, generic } = pickAssets(release.assets);
  pointButtonToAsset(el.windows, win);
  pointButtonToAsset(el.macArm, arm || generic);
  pointButtonToAsset(el.macIntel, intel || generic);
}

/** Encara no hi ha cap release publicada. */
export function renderNoReleases() {
  getElements().label.textContent = 'Encara no hi ha cap versió publicada';
}

/** No s'ha pogut consultar GitHub: s'ofereix l'enllaç directe a les releases. */
export function renderReleasesUnavailable() {
  getElements().label.innerHTML =
    `Consulta les versions disponibles a <a href="${RELEASES_PAGE}" target="_blank" rel="noopener">GitHub Releases</a>`;
}
