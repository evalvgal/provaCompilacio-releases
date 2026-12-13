/**
 * Pestanyes estil carpeta (accessibles amb teclat i lectors de pantalla).
 *
 * Funciona amb qualsevol contenidor .tabs-container que tingui:
 *   <nav class="tabs"> amb botons .tab-btn[data-tab="id-del-panell"]
 *   un .folder-body (o el mateix contenidor) amb els panells .tab-panel#id-del-panell
 * Admet grups independents, subpestanyes i pestanyes creades dinàmicament.
 */

export function getPanelsHost(container) {
  return container.querySelector(':scope > .folder-body') || container;
}

function findPanel(container, tabId) {
  return getPanelsHost(container).querySelector(`:scope > #${tabId}`) || container.querySelector(`#${tabId}`);
}

/** Atributs ARIA d'una pestanya i del seu panell. */
export function applyTabAria(container, button) {
  const tabId = button.dataset.tab;
  const panel = findPanel(container, tabId);
  const isActive = button.classList.contains('active');

  button.setAttribute('role', 'tab');
  button.id = button.id || `tabbtn-${tabId}`;
  button.setAttribute('aria-controls', tabId);
  button.setAttribute('aria-selected', isActive ? 'true' : 'false');
  button.tabIndex = isActive ? 0 : -1;

  if (panel) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
  }
}

/* ---------- Ombra als costats quan hi ha pestanyes amagades ---------- */

export function updateTabFade(nav) {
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

/* ---------- Activar i tancar pestanyes ---------- */

export function activateTab(container, tabId) {
  container.querySelectorAll(':scope > .tabs .tab-btn').forEach((button) => {
    button.classList.remove('active');
    button.setAttribute('aria-selected', 'false');
    button.tabIndex = -1;
  });

  getPanelsHost(container)
    .querySelectorAll(':scope > .tab-panel')
    .forEach((panel) => panel.classList.remove('active'));

  const targetButton = container.querySelector(`:scope > .tabs .tab-btn[data-tab="${tabId}"]`);
  const targetPanel = findPanel(container, tabId);

  if (targetButton) {
    targetButton.classList.add('active');
    targetButton.setAttribute('aria-selected', 'true');
    targetButton.tabIndex = 0;
    targetButton.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }
  if (targetPanel) targetPanel.classList.add('active');
}

function closeTab(container, nav, button) {
  const wasActive = button.classList.contains('active');
  const panel = findPanel(container, button.dataset.tab);

  button.remove();
  if (panel) panel.remove();

  if (wasActive) {
    const firstTab = nav.querySelector('.tab-btn');
    if (firstTab) {
      activateTab(container, firstTab.dataset.tab);
      firstTab.focus({ preventScroll: true });
    }
  }
  updateTabFade(nav);
}

/* ---------- Inicialització ---------- */

function setupTabsContainer(container) {
  const nav = container.querySelector(':scope > .tabs');
  if (!nav) return;

  nav.setAttribute('role', 'tablist');
  nav.querySelectorAll('.tab-btn').forEach((button) => applyTabAria(container, button));
  watchTabOverflow(nav);

  nav.addEventListener('click', (event) => {
    // Clic a la «×» de tancar pestanya
    const closeButton = event.target.closest('.close-tab');
    if (closeButton) {
      event.stopPropagation();
      closeTab(container, nav, closeButton.closest('.tab-btn'));
      return;
    }

    const button = event.target.closest('.tab-btn');
    if (button && button.dataset.tab) {
      activateTab(container, button.dataset.tab);
    }
  });

  // Teclat: fletxes, Inici/Fi i Supr (tanca les pestanyes que es poden tancar)
  nav.addEventListener('keydown', (event) => {
    const button = event.target.closest('.tab-btn');
    if (!button) return;

    const tabs = Array.from(nav.querySelectorAll('.tab-btn'));
    const index = tabs.indexOf(button);
    let next = null;

    if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
    else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
    else if (event.key === 'Home') next = tabs[0];
    else if (event.key === 'End') next = tabs[tabs.length - 1];
    else if (event.key === 'Delete' && button.querySelector('.close-tab')) {
      event.preventDefault();
      closeTab(container, nav, button);
      return;
    }

    if (next) {
      event.preventDefault();
      activateTab(container, next.dataset.tab);
      next.focus();
    }
  });
}

export function initTabs() {
  document.querySelectorAll('.tabs-container').forEach(setupTabsContainer);

  window.addEventListener('resize', updateAllTabFades);
  window.addEventListener('load', updateAllTabFades);
  updateAllTabFades();
}
