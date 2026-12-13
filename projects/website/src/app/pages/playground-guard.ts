import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

const KEY = 'tng-playground-reload';

/**
 * The playground compiles templates in the browser, which needs 'unsafe-eval'. The site's strict policy forbids that
 * everywhere except /playground (see public/_headers). When the page was reached by in-app navigation the strict policy is
 * still in force, so load /playground again as a full page once; if that still cannot compile, the page explains why.
 */
export function playgroundGuard(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
  if (typeof window === 'undefined') return true;
  try {
    new Function('return 0')();
    sessionStorage.removeItem(KEY);
    return true;
  } catch {
    // blocked by the policy of the page that is open now
  }
  try {
    if (sessionStorage.getItem(KEY)) {
      sessionStorage.removeItem(KEY);
      return true; // already reloaded once: show the page, which reports that compiling is blocked
    }
    sessionStorage.setItem(KEY, '1');
  } catch {
    return true;
  }
  window.location.assign(state.url);
  return false;
}

const GATEWAY_KEY = 'tng-gateway-reload';

/**
 * The instant-checkout page loads Razorpay and PayPal scripts, which the site's strict policy blocks everywhere else
 * (see the /instant-checkout block in public/_headers). The policy that applies is the one of the page that was loaded
 * from the server, so when this route is reached by in-app navigation it is loaded again as a full page, once.
 */
export function gatewayGuard(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const loaded = entry ? new URL(entry.name).pathname : '';
    if (loaded === state.url.split(/[?#]/)[0]) {
      sessionStorage.removeItem(GATEWAY_KEY);
      return true;
    }
    if (sessionStorage.getItem(GATEWAY_KEY)) {
      sessionStorage.removeItem(GATEWAY_KEY);
      return true; // already reloaded once: show the page anyway
    }
    sessionStorage.setItem(GATEWAY_KEY, '1');
  } catch {
    return true;
  }
  window.location.assign(state.url);
  return false;
}
