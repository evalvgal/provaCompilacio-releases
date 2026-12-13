import { OLD_RELEASES_PER_PAGE } from '../../config.js';
import { escapeHtml } from '../../core/html.js';
import { APPLE_ICON, WINDOWS_ICON } from '../icons.js';
import { formatReleaseDate, pickAssets } from '../../services/release-assets.js';
import { getFilteredReleases, getState, setPage } from './state.js';

/** Llistat de versions antigues amb paginació. */

function buildDownloadLinks(release) {
  const { win, arm, intel, generic } = pickAssets(release.assets);
  const link = (asset, content) =>
    `<a class="old-release-link" href="${escapeHtml(asset.browser_download_url)}">${content}</a>`;
  const links = [];

  if (win) links.push(link(win, `${WINDOWS_ICON}<span>Windows</span>`));
  if (arm) links.push(link(arm, `${APPLE_ICON}<span>Apple Silicon</span>`));
  else if (generic) links.push(link(generic, `${APPLE_ICON}<span>macOS (.zip)</span>`));
  if (intel && intel !== arm) links.push(link(intel, '💻 Intel'));

  if (links.length === 0 && release.html_url) {
    links.push(`<a class="old-release-link" href="${escapeHtml(release.html_url)}" target="_blank" rel="noopener">Veure release ↗</a>`);
  }
  return links.join('');
}

function buildReleaseItem(release) {
  const title = release.name || release.tag_name || 'Versió';
  const tag = release.tag_name ? `<span class="old-release-tag">${escapeHtml(release.tag_name)}</span>` : '';
  const date = formatReleaseDate(release);
  const dateBadge = date ? `<span class="old-release-date">Publicada el ${escapeHtml(date)}</span>` : '';

  return `
    <div class="old-release-item">
      <div class="old-release-info">
        <div class="old-release-title">${escapeHtml(title)} ${tag}</div>
        ${dateBadge}
      </div>
      <div class="old-release-links">
        ${buildDownloadLinks(release)}
      </div>
    </div>
  `;
}

function buildPagination(currentPage, totalPages) {
  let html = `
    <button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>&laquo; Anterior</button>
  `;

  for (let page = 1; page <= totalPages; page++) {
    const isCurrent = page === currentPage;
    html += `
      <button type="button" class="page-btn ${isCurrent ? 'active' : ''}" data-page="${page}" ${isCurrent ? 'aria-current="page"' : ''}>${page}</button>
    `;
  }

  html += `
    <button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''}>Següent &raquo;</button>
  `;
  return html;
}

export function renderList() {
  const listContainer = document.getElementById('old-releases-list');
  const paginationContainer = document.getElementById('old-releases-pagination');
  if (!listContainer || !paginationContainer) return;

  const { releases, page } = getState();

  if (releases.length === 0) {
    listContainer.innerHTML = '<p class="old-releases-empty">Encara no hi ha versions antigues publicades.</p>';
    paginationContainer.innerHTML = '';
    return;
  }

  const filtered = getFilteredReleases();
  if (filtered.length === 0) {
    listContainer.innerHTML = '<p class="old-releases-empty">No hi ha versions que coincideixin amb el filtre seleccionat.</p>';
    paginationContainer.innerHTML = '';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / OLD_RELEASES_PER_PAGE));
  if (page > totalPages) setPage(totalPages);

  const currentPage = getState().page;
  const start = (currentPage - 1) * OLD_RELEASES_PER_PAGE;

  listContainer.innerHTML = filtered
    .slice(start, start + OLD_RELEASES_PER_PAGE)
    .map(buildReleaseItem)
    .join('');

  paginationContainer.innerHTML = totalPages > 1 ? buildPagination(currentPage, totalPages) : '';
}
