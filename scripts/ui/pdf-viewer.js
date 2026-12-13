import { MANUAL_TAB_ID } from '../config.js';
import { escapeHtml } from '../core/html.js';
import { shouldOpenPdfExternally } from '../core/device.js';
import { activateTab, applyTabAria, getPanelsHost, updateTabFade } from './tabs.js';

/**
 * Botó «Veure el Manual»: obre el PDF en una pestanya nova dins de la guia
 * (al costat de «Dreceres de teclat»). En mòbils i tauletes deixa que l'enllaç
 * s'obri directament en una pestanya del navegador.
 */

function createManualTab(mainContainer, pdfUrl) {
  const nav = mainContainer.querySelector(':scope > .tabs');

  const tabButton = document.createElement('button');
  tabButton.className = 'tab-btn';
  tabButton.dataset.tab = MANUAL_TAB_ID;
  tabButton.setAttribute('aria-label', 'Manual PDF (premeu Supr per tancar la pestanya)');
  tabButton.innerHTML = '📄 Manual PDF <span class="close-tab" title="Tancar pestanya" aria-hidden="true">&times;</span>';
  nav.appendChild(tabButton);

  const panel = document.createElement('section');
  panel.id = MANUAL_TAB_ID;
  panel.className = 'tab-panel';
  panel.innerHTML = `
    <div class="pdf-viewer-header">
      <span>Visualitzant el manual d'usuari</span>
      <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener">Obre en pantalla completa ↗</a>
    </div>
    <iframe src="${escapeHtml(pdfUrl)}" class="pdf-iframe" title="Manual d'iaDaina"></iframe>
  `;
  getPanelsHost(mainContainer).appendChild(panel);

  applyTabAria(mainContainer, tabButton);
  updateTabFade(nav);
}

export function initPdfViewer() {
  const viewButton = document.getElementById('btn-view-manual');
  if (!viewButton) return;

  viewButton.addEventListener('click', (event) => {
    if (shouldOpenPdfExternally()) return; // l'enllaç ja té target="_blank"
    event.preventDefault();

    const mainContainer = document.querySelector('main.tabs-container');
    const nav = mainContainer.querySelector(':scope > .tabs');

    if (!nav.querySelector(`[data-tab="${MANUAL_TAB_ID}"]`)) {
      createManualTab(mainContainer, viewButton.getAttribute('href'));
    }

    activateTab(mainContainer, MANUAL_TAB_ID);
    mainContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
