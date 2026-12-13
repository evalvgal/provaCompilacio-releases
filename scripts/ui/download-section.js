import { getReleases } from '../services/releases-service.js';
import { renderLatestRelease, renderNoReleases, renderReleasesUnavailable } from './latest-release.js';
import { initReleaseHistory, showReleaseHistory, showReleaseHistoryError } from './release-history/index.js';

/**
 * Secció de descàrregues: consulta les releases de GitHub i omple
 * l'etiqueta de versió, els botons de descàrrega i les versions antigues.
 */
export async function initDownloadSection() {
  initReleaseHistory();

  const releases = await getReleases();

  if (releases === null) {
    renderReleasesUnavailable();
    showReleaseHistoryError();
    return;
  }

  if (releases.length === 0) {
    renderNoReleases();
    showReleaseHistory([], null);
    return;
  }

  const [latest] = releases;
  renderLatestRelease(latest);
  showReleaseHistory(releases, latest);
}
