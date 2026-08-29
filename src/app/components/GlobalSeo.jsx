import { useEffect, useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { getSeoForPath } from '../../config/seo';
import { SeoHead } from './SeoHead';
import { router } from '../routes';

/**
 * Syncs document meta with the current route (works outside individual page components).
 */
export function GlobalSeo() {
  const [pathname, setPathname] = useState(() => router.state.location.pathname);

  useEffect(() => {
    return router.subscribe((state) => {
      setPathname(state.location.pathname);
    });
  }, []);

  const seo = getSeoForPath(pathname);
  return <SeoHead {...seo} />;
}

export function SeoProvider({ children }) {
  return (
    <HelmetProvider>
      <GlobalSeo />
      {children}
    </HelmetProvider>
  );
}
