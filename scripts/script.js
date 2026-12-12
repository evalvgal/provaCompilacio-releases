const OLD_RELEASES_PER_PAGE = 5;
let allOlderReleases = [];
let selectedVersionKeys = new Set();
let currentOldReleasesPage = 1;
let isVersionDropdownOpen = false;

const WIN_SVG = `<svg class="win-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.45L10.94 4.37V11.5H3V5.45ZM3 18.55L10.94 19.63V12.5H3V18.55ZM11.82 19.75L21 21V12.5H11.82V19.75ZM11.82 4.25V11.5H21V3L11.82 4.25Z" fill="currentColor"/></svg>`;
const APPLE_SVG = `<svg class="apple-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" fill="currentColor"/></svg>`;

// Funció auxiliar per activar qualsevol pestanya dins del seu contenidor
function activateTab(container, tabId) {
  container.querySelectorAll(':scope > .tabs .tab-btn').forEach(b => b.classList.remove('active'));

  const panelsHost = container.querySelector(':scope > .folder-body') || container;
  panelsHost.querySelectorAll(':scope > .tab-panel').forEach(p => p.classList.remove('active'));

  const targetBtn = container.querySelector(`:scope > .tabs .tab-btn[data-tab="${tabId}"]`);
  const targetPanel = panelsHost.querySelector(`:scope > #${tabId}`) || container.querySelector(`#${tabId}`);

  if (targetBtn) {
    targetBtn.classList.add('active');
    targetBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
  if (targetPanel) targetPanel.classList.add('active');
}

// Pestanyes de navegació (suporta múltiples grups independents, subpestanyes i pestanyes dinàmiques)
document.querySelectorAll('.tabs-container').forEach(container => {
  const tabsNav = container.querySelector(':scope > .tabs');
  if (!tabsNav) return;

  tabsNav.addEventListener('click', (e) => {
    // Si es fa clic a la '×' de tancar pestanya
    const closeBtn = e.target.closest('.close-tab');
    if (closeBtn) {
      e.stopPropagation();
      const tabBtn = closeBtn.closest('.tab-btn');
      const tabId = tabBtn.dataset.tab;
      const wasActive = tabBtn.classList.contains('active');

      tabBtn.remove();
      const panelsHost = container.querySelector(':scope > .folder-body') || container;
      const panel = panelsHost.querySelector(`:scope > #${tabId}`) || container.querySelector(`#${tabId}`);
      if (panel) panel.remove();

      // Si estava activa, tornem a la primera pestanya disponible
      if (wasActive) {
        const firstTab = tabsNav.querySelector('.tab-btn');
        if (firstTab) activateTab(container, firstTab.dataset.tab);
      }
      return;
    }

    // Clic normal sobre una pestanya
    const btn = e.target.closest('.tab-btn');
    if (btn && btn.dataset.tab) {
      activateTab(container, btn.dataset.tab);
    }
  });
});

// Obrir el Manual PDF en una pestanya nova al costat de "Dreceres de teclat"
const viewManualBtn = document.getElementById('btn-view-manual');
if (viewManualBtn) {
  viewManualBtn.addEventListener('click', (e) => {
    e.preventDefault();

    const mainContainer = document.querySelector('main.tabs-container');
    const tabsNav = mainContainer.querySelector(':scope > .tabs');
    const folderBody = mainContainer.querySelector(':scope > .folder-body') || mainContainer;
    const manualTabId = 'manual-pdf-viewer';
    const pdfUrl = viewManualBtn.getAttribute('href');

    if (!tabsNav.querySelector(`[data-tab="${manualTabId}"]`)) {
      const newTabBtn = document.createElement('button');
      newTabBtn.className = 'tab-btn';
      newTabBtn.dataset.tab = manualTabId;
      newTabBtn.innerHTML = `📄 Manual PDF <span class="close-tab" title="Tancar pestanya">&times;</span>`;
      tabsNav.appendChild(newTabBtn);

      const newPanel = document.createElement('section');
      newPanel.id = manualTabId;
      newPanel.className = 'tab-panel';
      newPanel.innerHTML = `
        <div class="pdf-viewer-header">
          <span>Visualitzant el manual d'usuari</span>
          <a href="${pdfUrl}" target="_blank" rel="noopener">Obre en pantalla completa ↗</a>
        </div>
        <iframe src="${pdfUrl}" class="pdf-iframe" title="Manual d'iaDaina"></iframe>
      `;
      folderBody.appendChild(newPanel);
    }

    activateTab(mainContainer, manualTabId);
    mainContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// Cercador de dreceres
const searchInput = document.getElementById('shortcut-search');
searchInput.addEventListener('input', () => {
  const query = searchInput.value.toLowerCase().trim();
  document.querySelectorAll('#apps-shortcut-table tbody tr').forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(query) ? '' : 'none';
  });
});

function formatReleaseDate(releaseData) {
  const rawDate = releaseData.published_at || releaseData.created_at;
  return rawDate
    ? new Date(rawDate).toLocaleDateString('ca-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    : '';
}

function getReleaseTimestamp(releaseData) {
  const rawDate = releaseData.published_at || releaseData.created_at;
  const ts = rawDate ? Date.parse(rawDate) : 0;
  return Number.isNaN(ts) ? 0 : ts;
}

function getReleaseVersionKey(releaseData) {
  return String(releaseData.tag_name || releaseData.name || releaseData.id || '');
}

function getVersionSummaryText() {
  if (selectedVersionKeys.size === 0) {
    return 'Totes les versions';
  }
  const labels = [];
  allOlderReleases.forEach(rel => {
    const key = getReleaseVersionKey(rel);
    if (selectedVersionKeys.has(key)) {
      labels.push(rel.tag_name || rel.name || key);
    }
  });
  if (labels.length <= 2) {
    return labels.join(', ');
  }
  return `${labels.length} versions seleccionades`;
}

function buildReleaseLinksHtml(rel) {
  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const winAsset = assets.find(a => a.name.toLowerCase().endsWith('.exe'));
  const macArmAsset = assets.find(a => {
    const n = a.name.toLowerCase();
    return n.endsWith('.zip') && (n.includes('applesilicon') || n.includes('arm64') || n.includes('m1'));
  });
  const macIntelAsset = assets.find(a => {
    const n = a.name.toLowerCase();
    return n.endsWith('.zip') && (n.includes('intel') || n.includes('x86'));
  });
  const macGenericAsset = assets.find(a => a.name.toLowerCase().endsWith('.zip'));

  const links = [];
  if (winAsset) {
    links.push(`<a class="old-release-link" href="${winAsset.browser_download_url}">${WIN_SVG}<span>Windows</span></a>`);
  }
  if (macArmAsset) {
    links.push(`<a class="old-release-link" href="${macArmAsset.browser_download_url}">${APPLE_SVG}<span>Apple Silicon</span></a>`);
  } else if (macGenericAsset) {
    links.push(`<a class="old-release-link" href="${macGenericAsset.browser_download_url}">${APPLE_SVG}<span>macOS (.zip)</span></a>`);
  }
  if (macIntelAsset && macIntelAsset !== macArmAsset) {
    links.push(`<a class="old-release-link" href="${macIntelAsset.browser_download_url}">💻 Intel</a>`);
  }
  if (links.length === 0 && rel.html_url) {
    links.push(`<a class="old-release-link" href="${rel.html_url}" target="_blank" rel="noopener">Veure release ↗</a>`);
  }
  return links.join('');
}

function renderOldReleasesFilter() {
  const filterContainer = document.getElementById('old-releases-filter');
  if (!filterContainer) return;

  if (allOlderReleases.length === 0) {
    filterContainer.innerHTML = '';
    return;
  }

  const optionsHtml = allOlderReleases.map(rel => {
    const versionKey = getReleaseVersionKey(rel);
    const label = rel.tag_name || rel.name || versionKey;
    const isSelected = selectedVersionKeys.has(versionKey);
    return `
      <label class="multiselect-option ${isSelected ? 'selected' : ''}">
        <input
          type="checkbox"
          class="multiselect-checkbox"
          data-version-key="${encodeURIComponent(versionKey)}"
          ${isSelected ? 'checked' : ''}
        />
        <span>${label}</span>
      </label>
    `;
  }).join('');

  const clearBtnHtml = selectedVersionKeys.size > 0
    ? `<button type="button" class="version-filter-clear" id="clear-version-filter">Neteja (${selectedVersionKeys.size})</button>`
    : '';

  filterContainer.innerHTML = `
    <label class="version-filter-label" for="version-multiselect-toggle">Filtra per versió:</label>
    <div class="version-filter-controls">
      <div class="multiselect-dropdown ${isVersionDropdownOpen ? 'open' : ''}" id="version-multiselect">
        <button
          type="button"
          id="version-multiselect-toggle"
          class="multiselect-toggle"
          aria-expanded="${isVersionDropdownOpen ? 'true' : 'false'}"
        >
          <span class="multiselect-summary">${getVersionSummaryText()}</span>
          <span class="multiselect-arrow" aria-hidden="true">▾</span>
        </button>
        <div class="multiselect-menu" role="group" aria-label="Selecciona versions">
          ${optionsHtml}
        </div>
      </div>
      ${clearBtnHtml}
    </div>
  `;
}

function getFilteredOlderReleases() {
  if (selectedVersionKeys.size === 0) return allOlderReleases;
  return allOlderReleases.filter(rel => selectedVersionKeys.has(getReleaseVersionKey(rel)));
}

function renderOldReleasesPage() {
  const listContainer = document.getElementById('old-releases-list');
  const paginationContainer = document.getElementById('old-releases-pagination');
  if (!listContainer || !paginationContainer) return;

  if (allOlderReleases.length === 0) {
    listContainer.innerHTML = '<p class="old-releases-empty">Encara no hi ha versions antigues publicades.</p>';
    paginationContainer.innerHTML = '';
    return;
  }

  const filtered = getFilteredOlderReleases();
  if (filtered.length === 0) {
    listContainer.innerHTML = '<p class="old-releases-empty">No hi ha versions que coincideixin amb el filtre seleccionat.</p>';
    paginationContainer.innerHTML = '';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / OLD_RELEASES_PER_PAGE));
  if (currentOldReleasesPage > totalPages) {
    currentOldReleasesPage = totalPages;
  }

  const startIdx = (currentOldReleasesPage - 1) * OLD_RELEASES_PER_PAGE;
  const pageItems = filtered.slice(startIdx, startIdx + OLD_RELEASES_PER_PAGE);

  listContainer.innerHTML = pageItems.map(rel => {
    const title = rel.name || rel.tag_name || 'Versió';
    const tag = rel.tag_name ? `<span class="old-release-tag">${rel.tag_name}</span>` : '';
    const dateStr = formatReleaseDate(rel);
    const dateBadge = dateStr ? `<span class="old-release-date">Publicada el ${dateStr}</span>` : '';

    return `
      <div class="old-release-item">
        <div class="old-release-info">
          <div class="old-release-title">${title} ${tag}</div>
          ${dateBadge}
        </div>
        <div class="old-release-links">
          ${buildReleaseLinksHtml(rel)}
        </div>
      </div>
    `;
  }).join('');

  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }

  let pageButtonsHtml = `
    <button type="button" class="page-btn" data-page="${currentOldReleasesPage - 1}" ${currentOldReleasesPage === 1 ? 'disabled' : ''}>&laquo; Anterior</button>
  `;

  for (let p = 1; p <= totalPages; p++) {
    pageButtonsHtml += `
      <button type="button" class="page-btn ${p === currentOldReleasesPage ? 'active' : ''}" data-page="${p}">${p}</button>
    `;
  }

  pageButtonsHtml += `
    <button type="button" class="page-btn" data-page="${currentOldReleasesPage + 1}" ${currentOldReleasesPage === totalPages ? 'disabled' : ''}>Següent &raquo;</button>
  `;

  paginationContainer.innerHTML = pageButtonsHtml;
}

function initOldReleasesEvents() {
  const filterContainer = document.getElementById('old-releases-filter');
  const paginationContainer = document.getElementById('old-releases-pagination');

  if (filterContainer && !filterContainer.dataset.bound) {
    filterContainer.dataset.bound = 'true';

    filterContainer.addEventListener('click', (e) => {
      const clearBtn = e.target.closest('#clear-version-filter');
      if (clearBtn) {
        selectedVersionKeys.clear();
        currentOldReleasesPage = 1;
        renderOldReleasesFilter();
        renderOldReleasesPage();
        return;
      }

      const toggleBtn = e.target.closest('#version-multiselect-toggle');
      if (toggleBtn) {
        isVersionDropdownOpen = !isVersionDropdownOpen;
        renderOldReleasesFilter();
      }
    });

    filterContainer.addEventListener('change', (e) => {
      const checkbox = e.target.closest('.multiselect-checkbox');
      if (!checkbox) return;

      const key = decodeURIComponent(checkbox.dataset.versionKey || '');
      if (checkbox.checked) {
        selectedVersionKeys.add(key);
      } else {
        selectedVersionKeys.delete(key);
      }
      currentOldReleasesPage = 1;
      renderOldReleasesFilter();
      renderOldReleasesPage();
    });

    document.addEventListener('click', (e) => {
      if (!isVersionDropdownOpen) return;
      if (!e.target.closest('#version-multiselect')) {
        isVersionDropdownOpen = false;
        renderOldReleasesFilter();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isVersionDropdownOpen) {
        isVersionDropdownOpen = false;
        renderOldReleasesFilter();
      }
    });
  }

  if (paginationContainer && !paginationContainer.dataset.bound) {
    paginationContainer.dataset.bound = 'true';
    paginationContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.page-btn');
      if (!btn || btn.disabled) return;
      const targetPage = Number(btn.dataset.page);
      if (!Number.isNaN(targetPage) && targetPage >= 1) {
        currentOldReleasesPage = targetPage;
        renderOldReleasesPage();
        const filterEl = document.getElementById('old-releases-filter');
        if (filterEl) filterEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }
}

function setupOldReleases(allReleases, currentRelease) {
  const container = document.getElementById('old-releases-list');
  const paginationContainer = document.getElementById('old-releases-pagination');
  if (!container) return;

  initOldReleasesEvents();

  if (!Array.isArray(allReleases) || allReleases.length === 0) {
    allOlderReleases = [];
    container.innerHTML = '<p class="old-releases-empty">Encara no hi ha versions antigues publicades.</p>';
    if (paginationContainer) paginationContainer.innerHTML = '';
    return;
  }

  const currentId = currentRelease && currentRelease.id != null ? currentRelease.id : null;
  const currentTag = currentRelease && currentRelease.tag_name ? currentRelease.tag_name : null;

  const sorted = [...allReleases].sort((a, b) => getReleaseTimestamp(b) - getReleaseTimestamp(a));

  allOlderReleases = sorted.filter(rel => {
    if (currentId != null && rel.id === currentId) return false;
    if (!currentId && currentTag && rel.tag_name === currentTag) return false;
    return true;
  });

  selectedVersionKeys.clear();
  currentOldReleasesPage = 1;
  isVersionDropdownOpen = false;

  renderOldReleasesFilter();
  renderOldReleasesPage();
}

function applyReleaseAssets(releaseData) {
  const versionLabel = document.getElementById('version-label');
  const btnWin = document.getElementById('btn-windows');
  const btnMacArm = document.getElementById('btn-mac-arm');
  const btnMacIntel = document.getElementById('btn-mac-intel');
  const subWin = document.getElementById('sub-win');
  const subMacArm = document.getElementById('sub-mac-arm');
  const subMacIntel = document.getElementById('sub-mac-intel');

  const formattedDate = formatReleaseDate(releaseData);

  versionLabel.innerHTML = formattedDate
    ? `<span class="version-text"><span class="version-main">Última versió disponible: ${releaseData.tag_name}</span><span class="version-date">Publicada el ${formattedDate}</span></span>`
    : `<span class="version-text"><span class="version-main">Última versió disponible: ${releaseData.tag_name}</span></span>`;

  if (!Array.isArray(releaseData.assets)) return;

  const winAsset = releaseData.assets.find(a => a.name.toLowerCase().endsWith('.exe'));
  const macArmAsset = releaseData.assets.find(a => {
    const n = a.name.toLowerCase();
    return n.endsWith('.zip') && (n.includes('applesilicon') || n.includes('arm64') || n.includes('m1'));
  });
  const macIntelAsset = releaseData.assets.find(a => {
    const n = a.name.toLowerCase();
    return n.endsWith('.zip') && (n.includes('intel') || n.includes('x86'));
  });
  // Fallback si hi ha un únic .zip genèric de macOS
  const macGenericAsset = releaseData.assets.find(a => a.name.toLowerCase().endsWith('.zip'));

  if (winAsset) {
    btnWin.href = winAsset.browser_download_url;
    subWin.textContent = winAsset.name;
  }
  if (macArmAsset) {
    btnMacArm.href = macArmAsset.browser_download_url;
    subMacArm.textContent = macArmAsset.name;
  } else if (macGenericAsset) {
    btnMacArm.href = macGenericAsset.browser_download_url;
    subMacArm.textContent = macGenericAsset.name;
  }
  if (macIntelAsset) {
    btnMacIntel.href = macIntelAsset.browser_download_url;
    subMacIntel.textContent = macIntelAsset.name;
  } else if (macGenericAsset) {
    btnMacIntel.href = macGenericAsset.browser_download_url;
    subMacIntel.textContent = macGenericAsset.name;
  }
}

// Detecció automàtica de l'última Release i de l'historial de versions antigues
async function loadReleases() {
  const versionLabel = document.getElementById('version-label');
  const oldReleasesContainer = document.getElementById('old-releases-list');

  let latestData = null;
  try {
    const latestResp = await fetch('https://api.github.com/repos/evalvgal/provaCompilacio-releases/releases/latest');
    if (latestResp.ok) {
      latestData = await latestResp.json();
      applyReleaseAssets(latestData);
    }
  } catch (_) {}

  try {
    const listResp = await fetch('https://api.github.com/repos/evalvgal/provaCompilacio-releases/releases');
    if (!listResp.ok) throw new Error('No releases list');
    const list = await listResp.json();

    if (Array.isArray(list) && list.length > 0) {
      const sorted = [...list].sort((a, b) => getReleaseTimestamp(b) - getReleaseTimestamp(a));
      if (!latestData) {
        latestData = sorted[0];
        applyReleaseAssets(latestData);
      }
      setupOldReleases(sorted, latestData);
      return;
    }
  } catch (_) {}

  if (!latestData) {
    versionLabel.textContent = 'Consulta les versions disponibles a GitHub Releases';
  }
  if (oldReleasesContainer) {
    oldReleasesContainer.innerHTML = '<p class="old-releases-empty">No s\'han pogut carregar les versions anteriors.</p>';
  }
}

loadReleases();