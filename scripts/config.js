/**
 * Configuració global del portal.
 * Si el repositori canvia de nom o de propietari, només cal tocar aquest fitxer.
 */

const GITHUB_OWNER = 'evalvgal';
const GITHUB_REPO = 'provaCompilacio-releases';

// GitHub
export const RELEASES_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=100`;
export const RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;

// Memòria cau de les versions (sessionStorage) per no esgotar el límit de l'API de GitHub
export const RELEASES_CACHE_KEY = 'iaDaina.releases.v1';
export const RELEASES_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minuts

// Versions antigues
export const OLD_RELEASES_PER_PAGE = 5;

// Visor del manual PDF
export const MANUAL_TAB_ID = 'manual-pdf-viewer';
