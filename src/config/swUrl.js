/** Keep in sync with `CACHE_VERSION` inside `public/sw.js`. */
export const SW_CACHE_VERSION = '2026-08-08-v5';

/** Versioned URL forces Chrome/TWA to fetch a new worker after deploys. */
export const SW_URL = `${process.env.PUBLIC_URL || ''}/sw.js?v=${SW_CACHE_VERSION}`;
