/** Detecció del tipus de dispositiu. */

/**
 * En mòbils i tauletes el PDF dins d'un iframe no es veu bé:
 * és millor obrir-lo directament en una pestanya nova.
 */
export function shouldOpenPdfExternally() {
  const userAgent = navigator.userAgent || '';
  const isMobileUserAgent = /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isMobileUserAgent || isIPadOS || window.matchMedia('(max-width: 768px)').matches;
}
