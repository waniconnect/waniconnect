const { createProxyMiddleware } = require('http-proxy-middleware');

const target = process.env.REACT_APP_API_PROXY || 'http://127.0.0.1:4000';

/** WebSockets only — REST uses direct http://host:4000/api in dev (see src/config/devBackend.js). */
module.exports = function setupProxy(app) {
  app.use(
    '/socket.io',
    createProxyMiddleware({
      target,
      changeOrigin: true,
      ws: true,
    }),
  );
};
