import { escapeHtml } from './html.js';

/**
 * Carrega els fragments HTML (carpeta /partials) indicats amb l'atribut data-include.
 *
 * Exemple:
 *   <section id="guia" data-include="partials/quick-guide.html"></section>
 *
 * Totes les peticions es fan en paral·lel. Si un fragment no es pot carregar,
 * es mostra un missatge en lloc seu i la resta de la pàgina continua funcionant.
 */
export async function loadPartials(root = document) {
  const hosts = Array.from(root.querySelectorAll('[data-include]'));

  await Promise.all(hosts.map(async (host) => {
    const url = host.dataset.include;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      host.innerHTML = await response.text();
    } catch (error) {
      console.error(`No s'ha pogut carregar ${url}:`, error);
      host.innerHTML = `<p class="partial-error">No s'ha pogut carregar aquest contingut. <a href="${escapeHtml(url)}">Torna-ho a provar</a>.</p>`;
    } finally {
      host.removeAttribute('data-include');
      host.removeAttribute('aria-busy');
    }
  }));
}
