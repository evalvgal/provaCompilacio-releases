// Funció auxiliar per activar qualsevol pestanya dins del seu contenidor
function activateTab(container, tabId) {
  container.querySelectorAll(':scope > .tabs .tab-btn').forEach(b => b.classList.remove('active'));
  container.querySelectorAll(':scope > .tab-panel').forEach(p => p.classList.remove('active'));

  const targetBtn = container.querySelector(`:scope > .tabs .tab-btn[data-tab="${tabId}"]`);
  const targetPanel = container.querySelector(`#${tabId}`);

  if (targetBtn) targetBtn.classList.add('active');
  if (targetPanel) targetPanel.classList.add('active');
}

// Pestanyes de navegació (suporta múltiples grups independents i pestanyes dinàmiques)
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
      const panel = container.querySelector(`#${tabId}`);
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
      mainContainer.appendChild(newPanel);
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

function applyReleaseAssets(releaseData) {
  const versionLabel = document.getElementById('version-label');
  const btnWin = document.getElementById('btn-windows');
  const btnMacArm = document.getElementById('btn-mac-arm');
  const btnMacIntel = document.getElementById('btn-mac-intel');
  const subWin = document.getElementById('sub-win');
  const subMacArm = document.getElementById('sub-mac-arm');
  const subMacIntel = document.getElementById('sub-mac-intel');

  const rawDate = releaseData.published_at || releaseData.created_at;
  const formattedDate = rawDate
    ? new Date(rawDate).toLocaleDateString('ca-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    : '';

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

// Detecció automàtica de l'última Release de GitHub (provaCompilacio-releases)
async function loadLatestRelease() {
  const versionLabel = document.getElementById('version-label');
  try {
    const response = await fetch('https://api.github.com/repos/evalvgal/provaCompilacio-releases/releases/latest');
    if (!response.ok) throw new Error('No latest release');
    const data = await response.json();
    applyReleaseAssets(data);
  } catch (err) {
    try {
      const listResp = await fetch('https://api.github.com/repos/evalvgal/provaCompilacio-releases/releases');
      const list = await listResp.json();
      if (Array.isArray(list) && list.length > 0) {
        applyReleaseAssets(list[0]);
        return;
      }
    } catch (_) {}
    versionLabel.textContent = 'Consulta les versions disponibles a GitHub Releases';
  }
}

loadLatestRelease();