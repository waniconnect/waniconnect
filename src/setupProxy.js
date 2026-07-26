const { createProxyMiddleware } = require('http-proxy-middleware');

const target = process.env.REACT_APP_API_PROXY || 'http://127.0.0.1:4000';

/**
 * Proxy /api so browser URLs like http://localhost:3000/api/... hit Nest,
 * not React Router (which otherwise shows a 404 page).
 * Axios in the app still prefers http://host:4000/api in development.
 */
module.exports = function setupProxy(app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target,
      changeOrigin: true,
    }),
  );
  app.use(
    '/socket.io',
    createProxyMiddleware({
      target,
      changeOrigin: true,
      ws: true,
    }),
  );
};
