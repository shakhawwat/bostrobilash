import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Centralized Route-Based Scroll Management (Storefront & Admin Panel)
 * 
 * Rules:
 * 1. Resets scroll position immediately to (0, 0) upon new pathname navigation (PUSH / REPLACE).
 * 2. Does NOT reset scroll on query param changes (search, filters, pagination, sort, tab updates).
 * 3. Does NOT reset scroll on background polling, chat heartbeats, or form input modifications.
 * 4. Preserves browser Back / Forward restoration on POP navigation.
 * 5. Honors anchor (#hash) navigation.
 * 6. Resets all possible containers: window, html, body, .bb-admin-content, .bb-admin-main, .bb-storefront-main.
 * 7. Leaves sidebar navigation scroll, modals, and chatbox messages scroll completely intact.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const prevPathnameRef = useRef(pathname);

  useLayoutEffect(() => {
    const isNewRoute = prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    // If navigation has an anchor (#section), scroll to targeted element
    if (hash) {
      const element = document.getElementById(hash.replace('#', ''));
      if (element) {
        element.scrollIntoView({ behavior: 'instant' });
        return;
      }
    }

    // On POP navigation (browser Back / Forward), let the browser restore scroll position
    if (navigationType === 'POP') {
      return;
    }

    // Only reset scroll when the route pathname actually changed (avoids resetting on query filter updates)
    if (!isNewRoute) {
      return;
    }

    // 1. Reset standard browser window scroll instantly
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant'
    });

    // 2. Reset html & body elements
    if (document.documentElement && document.documentElement.scrollTop > 0) {
      document.documentElement.scrollTop = 0;
    }
    if (document.body && document.body.scrollTop > 0) {
      document.body.scrollTop = 0;
    }

    // 3. Reset Admin Panel containers if any independent scrolling exists
    const adminMain = document.querySelector('.bb-admin-main');
    if (adminMain && adminMain.scrollTop > 0) {
      adminMain.scrollTop = 0;
    }

    const adminContent = document.querySelector('.bb-admin-content');
    if (adminContent && adminContent.scrollTop > 0) {
      adminContent.scrollTop = 0;
    }

    // 4. Reset Storefront main container
    const storefrontMain = document.querySelector('.bb-storefront-main');
    if (storefrontMain && storefrontMain.scrollTop > 0) {
      storefrontMain.scrollTop = 0;
    }
  }, [pathname, hash, navigationType]);

  return null;
}
