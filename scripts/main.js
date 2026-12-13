/**
 * Punt d'entrada del portal de descàrregues d'iaDaina.
 *
 * Ordre d'arrencada:
 *  1. Es carreguen els fragments HTML (/partials) dins els panells.
 *  2. Un cop tot el DOM és a la pàgina, s'activen els components.
 *  3. Es consulten les releases de GitHub (no bloqueja la resta de la pàgina).
 */
import { loadPartials } from './core/partials.js';
import { initTabs } from './ui/tabs.js';
import { initPdfViewer } from './ui/pdf-viewer.js';
import { initShortcutSearch } from './ui/shortcut-search.js';
import { initDownloadSection } from './ui/download-section.js';

async function startApp() {
  await loadPartials();

  initTabs();
  initPdfViewer();
  initShortcutSearch();
  initDownloadSection();
}

startApp();
