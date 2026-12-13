/**
 * Configuració global del portal.
 * Si el repositori canvia de nom o de propietari, només cal tocar aquest fitxer.
 */

const GITHUB_OWNER = 'evalvgal';
const GITHUB_REPO = 'provaCompilacio-releases';

// GitHub
export const RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=100`;
export const RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

// Còpia de reserva de les versions (sessionStorage), només per si GitHub no respon
export const RELEASES_CACHE_KEY = 'iaDaina.releases.v1';

// Versions antigues
export const OLD_RELEASES_PER_PAGE = 5;

// Visor del manual PDF
export const MANUAL_TAB_ID = 'manual-pdf-viewer';
