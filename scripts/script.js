const OLD_RELEASES_PER_PAGE = 5;
const RELEASES_API = 'https://api.github.com/repos/evalvgal/provaCompilacio-releases/releases?per_page=100';
const RELEASES_PAGE = 'https://github.com/evalvgal/provaCompilacio-releases/releases';
const RELEASES_CACHE_KEY = 'iaDaina.releases.v1';
const RELEASES_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minuts

let allOlderReleases = [];
let selectedVersionKeys = new Set();
let currentOldReleasesPage = 1;
let isVersionDropdownOpen = false;

const WIN_SVG = `<svg class="win-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.45L10.94 4.37V11.5H3V5.45ZM3 18.55L10.94 19.63V12.5H3V18.55ZM11.82 19.75L21 21V12.5H11.82V19.75ZM11.82 4.25V11.5H21V3L11.82 4.25Z" fill="currentColor"/></svg>`;
const APPLE_SVG = `<svg class="apple-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" fill="currentColor"/></svg>`;

// Escapa text abans d'inserir-lo amb innerHTML
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* ============================================================
   PESTANYES (accessibles amb teclat i lectors de pantalla)
   ============================================================ */

function getPanelsHost(container) {
  return container.querySelector(':scope > .folder-body') || container;
}

function findPanel(container, tabId) {
  return getPanelsHost(container).querySelector(`:scope > #${tabId}`) || container.querySelector(`#${tabId}`);
}

// Atributs ARIA d'una pestanya i del seu panell
function applyTabAria(container, btn) {
  const tabId = btn.dataset.tab;
  const panel = findPanel(container, tabId);
  const isActive = btn.classList.contains('active');
  btn.setAttribute('role', 'tab');
  btn.id = btn.id || `tabbtn-${tabId}`;
  btn.setAttribute('aria-controls', tabId);
  btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  btn.tabIndex = isActive ? 0 : -1;
  if (panel) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', btn.id);
  }
}

// Ombra als costats quan hi ha pestanyes amagades que es poden desplaçar
function updateTabFade(nav) {
  const maxScroll = nav.scrollWidth - nav.clientWidth;
  nav.classList.toggle('fade-left', nav.scrollLeft > 4);
  nav.classList.toggle('fade-right', nav.scrollLeft < maxScroll - 4);
}

function watchTabOverflow(nav) {
  nav.addEventListener('scroll', () => updateTabFade(nav), { passive: true });
  updateTabFade(nav);
}

function updateAllTabFades() {
  document.querySelectorAll('.tabs.folder-tabs').forEach(updateTabFade);
}

// Activa una pestanya dins del seu contenidor
function activateTab(container, tabId) {
  container.querySelectorAll(':scope > .tabs .tab-btn').forEach((b) => {
    b.classList.remove('active');
    b.setAttribute('aria-selected', 'false');
    b.tabIndex = -1;
  });

  getPanelsHost(container).querySelectorAll(':scope > .tab-panel').forEach((p) => p.classList.remove('active'));

  const targetBtn = container.querySelector(`:scope > .tabs .tab-btn[data-tab="${tabId}"]`);
  const targetPanel = findPanel(container, tabId);

  if (targetBtn) {
    targetBtn.classList.add('active');
    targetBtn.setAttribute('aria-selected', 'true');
    targetBtn.tabIndex = 0;
    targetBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
  if (targetPanel) targetPanel.classList.add('active');
}

function closeTab(container, tabsNav, tabBtn) {
  const wasActive = tabBtn.classList.contains('active');
  const panel = findPanel(container, tabBtn.dataset.tab);

  tabBtn.remove();
  if (panel) panel.remove();

  if (wasActive) {
    const firstTab = tabsNav.querySelector('.tab-btn');
    if (firstTab) {
      activateTab(container, firstTab.dataset.tab);
      firstTab.focus({ preventScroll: true });
    }
  }
  updateTabFade(tabsNav);
}

// Pestanyes de navegació (grups independents, subpestanyes i pestanyes dinàmiques)
document.querySelectorAll('.tabs-container').forEach((container) => {
  const tabsNav = container.querySelector(':scope > .tabs');
  if (!tabsNav) return;

  tabsNav.setAttribute('role', 'tablist');
  tabsNav.querySelectorAll('.tab-btn').forEach((btn) => applyTabAria(container, btn));
  watchTabOverflow(tabsNav);

  tabsNav.addEventListener('click', (e) => {
    // Clic a la «×» de tancar pestanya
    const closeBtn = e.target.closest('.close-tab');
    if (closeBtn) {
      e.stopPropagation();
      closeTab(container, tabsNav, closeBtn.closest('.tab-btn'));
      return;
    }

    const btn = e.target.closest('.tab-btn');
    if (btn && btn.dataset.tab) {
      activateTab(container, btn.dataset.tab);
    }
  });

  // Teclat: fletxes, Inici/Fi i Supr (tanca les pestanyes que es poden tancar)
  tabsNav.addEventListener('keydown', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;

    const tabs = Array.from(tabsNav.querySelectorAll('.tab-btn'));
    const i = tabs.indexOf(btn);
    let next = null;

    if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
    else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === 'Home') next = tabs[0];
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    else if (e.key === 'Delete' && btn.querySelector('.close-tab')) {
      e.preventDefault();
      closeTab(container, tabsNav, btn);
      return;
    }

    if (next) {
      e.preventDefault();
      activateTab(container, next.dataset.tab);
      next.focus();
    }
  });
});

window.addEventListener('resize', updateAllTabFades);
window.addEventListener('load', updateAllTabFades);

/* ============================================================
   MANUAL PDF
   ============================================================ */

// En mòbils i tauletes el PDF dins d'un iframe no es veu bé: s'obre directament en una pestanya nova
function shouldOpenPdfExternally() {
  const ua = navigator.userAgent || '';
  const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isMobileUA || isIPadOS || window.matchMedia('(max-width: 768px)').matches;
}

// Obrir el Manual PDF en una pestanya nova al costat de «Dreceres de teclat»
const viewManualBtn = document.getElementById('btn-view-manual');
if (viewManualBtn) {
  viewManualBtn.addEventListener('click', (e) => {
    if (shouldOpenPdfExternally()) return; // l'enllaç ja té target="_blank"
    e.preventDefault();

    const mainContainer = document.querySelector('main.tabs-container');
    const tabsNav = mainContainer.querySelector(':scope > .tabs');
    const folderBody = getPanelsHost(mainContainer);
    const manualTabId = 'manual-pdf-viewer';
    const pdfUrl = viewManualBtn.getAttribute('href');

    if (!tabsNav.querySelector(`[data-tab="${manualTabId}"]`)) {
      const newTabBtn = document.createElement('button');
      newTabBtn.className = 'tab-btn';
      newTabBtn.dataset.tab = manualTabId;
      newTabBtn.setAttribute('aria-label', 'Manual PDF (premeu Supr per tancar la pestanya)');
      newTabBtn.innerHTML = `📄 Manual PDF <span class="close-tab" title="Tancar pestanya" aria-hidden="true">&times;</span>`;
      tabsNav.appendChild(newTabBtn);

      const newPanel = document.createElement('section');
      newPanel.id = manualTabId;
      newPanel.className = 'tab-panel';
      newPanel.innerHTML = `
        <div class="pdf-viewer-header">
          <span>Visualitzant el manual d'usuari</span>
          <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener">Obre en pantalla completa ↗</a>
        </div>
        <iframe src="${escapeHtml(pdfUrl)}" class="pdf-iframe" title="Manual d'iaDaina"></iframe>
      `;
      folderBody.appendChild(newPanel);

      applyTabAria(mainContainer, newTabBtn);
      updateTabFade(tabsNav);
    }

    activateTab(mainContainer, manualTabId);
    mainContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ============================================================
   CERCADOR DE DRECERES
   ============================================================ */

const searchInput = document.getElementById('shortcut-search');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase().trim();
    document.querySelectorAll('#apps-shortcut-table tbody tr').forEach((row) => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(query) ? '' : 'none';
    });
  });
}

/* ============================================================
   RELEASES (GitHub)
   ============================================================ */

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

function getFilteredOlderReleases() {
  if (selectedVersionKeys.size === 0) return allOlderReleases;
  return allOlderReleases.filter(rel => selectedVersionKeys.has(getReleaseVersionKey(rel)));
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

// Troba els fitxers de cada plataforma dins una release
function pickAssets(assets) {
  const list = Array.isArray(assets) ? assets : [];
  const name = (a) => String(a.name || '').toLowerCase();
  return {
    win: list.find((a) => name(a).endsWith('.exe')),
    arm: list.find((a) => {
      const n = name(a);
      return n.endsWith('.zip') && (n.includes('applesilicon') || n.includes('arm64') || n.includes('m1'));
    }),
    intel: list.find((a) => {
      const n = name(a);
      return n.endsWith('.zip') && (n.includes('intel') || n.includes('x86'));
    }),
    // Si només hi ha un .zip genèric de macOS
    generic: list.find((a) => name(a).endsWith('.zip'))
  };
}

function buildReleaseLinksHtml(rel) {
  const { win, arm, intel, generic } = pickAssets(rel.assets);
  const links = [];

  if (win) {
    links.push(`<a class="old-release-link" href="${escapeHtml(win.browser_download_url)}">${WIN_SVG}<span>Windows</span></a>`);
  }
  if (arm) {
    links.push(`<a class="old-release-link" href="${escapeHtml(arm.browser_download_url)}">${APPLE_SVG}<span>Apple Silicon</span></a>`);
  } else if (generic) {
    links.push(`<a class="old-release-link" href="${escapeHtml(generic.browser_download_url)}">${APPLE_SVG}<span>macOS (.zip)</span></a>`);
  }
  if (intel && intel !== arm) {
    links.push(`<a class="old-release-link" href="${escapeHtml(intel.browser_download_url)}">💻 Intel</a>`);
  }
  if (links.length === 0 && rel.html_url) {
    links.push(`<a class="old-release-link" href="${escapeHtml(rel.html_url)}" target="_blank" rel="noopener">Veure release ↗</a>`);
  }
  return links.join('');
}

/* ---------- Filtre de versions (el DOM es crea una vegada i s'actualitza al lloc) ---------- */

function renderOldReleasesFilter() {
  const filterContainer = document.getElementById('old-releases-filter');
  if (!filterContainer) return;

  if (allOlderReleases.length === 0) {
    filterContainer.innerHTML = '';
    return;
  }

  const optionsHtml = allOlderReleases.map((rel) => {
    const versionKey = getReleaseVersionKey(rel);
    const label = rel.tag_name || rel.name || versionKey;
    return `
      <label class="multiselect-option">
        <input type="checkbox" class="multiselect-checkbox" data-version-key="${encodeURIComponent(versionKey)}" />
        <span>${escapeHtml(label)}</span>
      </label>
    `;
  }).join('');

  filterContainer.innerHTML = `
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

  updateVersionFilterUI();
}

function updateVersionFilterUI() {
  const dropdown = document.getElementById('version-multiselect');
  if (!dropdown) return;

  dropdown.classList.toggle('open', isVersionDropdownOpen);
  dropdown.querySelector('.multiselect-toggle').setAttribute('aria-expanded', String(isVersionDropdownOpen));
  dropdown.querySelector('.multiselect-summary').textContent = getVersionSummaryText();

  dropdown.querySelectorAll('.multiselect-checkbox').forEach((cb) => {
    const key = decodeURIComponent(cb.dataset.versionKey || '');
    const isSelected = selectedVersionKeys.has(key);
    cb.checked = isSelected;
    cb.closest('.multiselect-option').classList.toggle('selected', isSelected);
  });

  const clearBtn = document.getElementById('clear-version-filter');
  if (clearBtn) {
    clearBtn.hidden = selectedVersionKeys.size === 0;
    clearBtn.textContent = `Neteja (${selectedVersionKeys.size})`;
  }
}

function setVersionDropdownOpen(open) {
  isVersionDropdownOpen = open;
  updateVersionFilterUI();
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

  listContainer.innerHTML = pageItems.map((rel) => {
    const title = rel.name || rel.tag_name || 'Versió';
    const tag = rel.tag_name ? `<span class="old-release-tag">${escapeHtml(rel.tag_name)}</span>` : '';
    const dateStr = formatReleaseDate(rel);
    const dateBadge = dateStr ? `<span class="old-release-date">Publicada el ${escapeHtml(dateStr)}</span>` : '';

    return `
      <div class="old-release-item">
        <div class="old-release-info">
          <div class="old-release-title">${escapeHtml(title)} ${tag}</div>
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
      <button type="button" class="page-btn ${p === currentOldReleasesPage ? 'active' : ''}" data-page="${p}" ${p === currentOldReleasesPage ? 'aria-current="page"' : ''}>${p}</button>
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
      if (e.target.closest('#clear-version-filter')) {
        selectedVersionKeys.clear();
        currentOldReleasesPage = 1;
        updateVersionFilterUI();
        renderOldReleasesPage();
        return;
      }

      if (e.target.closest('#version-multiselect-toggle')) {
        setVersionDropdownOpen(!isVersionDropdownOpen);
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
      updateVersionFilterUI();
      renderOldReleasesPage();
    });

    document.addEventListener('click', (e) => {
      if (isVersionDropdownOpen && !e.target.closest('#version-multiselect')) {
        setVersionDropdownOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isVersionDropdownOpen) {
        setVersionDropdownOpen(false);
        const toggle = document.getElementById('version-multiselect-toggle');
        if (toggle) toggle.focus();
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

/* ---------- Última versió ---------- */

function applyReleaseAssets(releaseData) {
  const versionLabel = document.getElementById('version-label');
  const btnWin = document.getElementById('btn-windows');
  const btnMacArm = document.getElementById('btn-mac-arm');
  const btnMacIntel = document.getElementById('btn-mac-intel');
  const subWin = document.getElementById('sub-win');
  const subMacArm = document.getElementById('sub-mac-arm');
  const subMacIntel = document.getElementById('sub-mac-intel');

  const formattedDate = formatReleaseDate(releaseData);
  const tag = escapeHtml(releaseData.tag_name || releaseData.name || '');

  versionLabel.innerHTML = formattedDate
    ? `<span class="version-text"><span class="version-main">Última versió disponible: ${tag}</span><span class="version-date">Publicada el ${escapeHtml(formattedDate)}</span></span>`
    : `<span class="version-text"><span class="version-main">Última versió disponible: ${tag}</span></span>`;

  const { win, arm, intel, generic } = pickAssets(releaseData.assets);

  if (win) {
    btnWin.href = win.browser_download_url;
    subWin.textContent = win.name;
  }
  const armAsset = arm || generic;
  if (armAsset) {
    btnMacArm.href = armAsset.browser_download_url;
    subMacArm.textContent = armAsset.name;
  }
  const intelAsset = intel || generic;
  if (intelAsset) {
    btnMacIntel.href = intelAsset.browser_download_url;
    subMacIntel.textContent = intelAsset.name;
  }
}

/* ---------- Càrrega amb una sola crida a l'API i memòria cau ---------- */

function slimRelease(r) {
  return {
    id: r.id,
    tag_name: r.tag_name,
    name: r.name,
    published_at: r.published_at,
    created_at: r.created_at,
    html_url: r.html_url,
    assets: Array.isArray(r.assets)
      ? r.assets.map((a) => ({ name: a.name, browser_download_url: a.browser_download_url }))
      : []
  };
}

function readReleasesCache(ignoreAge) {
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

function writeReleasesCache(data) {
  try {
    sessionStorage.setItem(RELEASES_CACHE_KEY, JSON.stringify({ t: Date.now(), data }));
  } catch (_) {}
}

async function fetchReleases() {
  const resp = await fetch(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' } });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const list = await resp.json();
  if (!Array.isArray(list)) throw new Error('Format inesperat');
  return list.filter((r) => !r.draft).map(slimRelease);
}

// Detecció automàtica de l'última release (incloses les pre-release) i de l'historial
async function loadReleases() {
  const versionLabel = document.getElementById('version-label');
  const oldReleasesContainer = document.getElementById('old-releases-list');

  let releases = readReleasesCache(false);
  if (!releases) {
    try {
      releases = await fetchReleases();
      writeReleasesCache(releases);
    } catch (_) {
      // Si GitHub limita les peticions o no hi ha xarxa, s'usa l'última còpia guardada
      releases = readReleasesCache(true);
    }
  }

  if (releases && releases.length > 0) {
    const sorted = [...releases].sort((a, b) => getReleaseTimestamp(b) - getReleaseTimestamp(a));
    const latest = sorted[0];
    applyReleaseAssets(latest);
    setupOldReleases(sorted, latest);
    return;
  }

  if (releases && releases.length === 0) {
    versionLabel.textContent = 'Encara no hi ha cap versió publicada';
    if (oldReleasesContainer) {
      oldReleasesContainer.innerHTML = '<p class="old-releases-empty">Encara no hi ha versions antigues publicades.</p>';
    }
    return;
  }

  versionLabel.innerHTML = `Consulta les versions disponibles a <a href="${RELEASES_PAGE}" target="_blank" rel="noopener">GitHub Releases</a>`;
  if (oldReleasesContainer) {
    oldReleasesContainer.innerHTML = '<p class="old-releases-empty">No s\'han pogut carregar les versions anteriors.</p>';
  }
}

loadReleases();