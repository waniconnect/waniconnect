const http = require('http');
const { createProxyMiddleware } = require('http-proxy-middleware');

const target = process.env.REACT_APP_API_PROXY || 'http://127.0.0.1:4000';

/**
 * Keep-alive across Nest restarts leaves half-open sockets that hang forever
 * (CRA proxy never returns → React skeletons never clear). Fresh connections
 * per request fail fast when the backend is down or was restarted.
 */
const noKeepAliveAgent = new http.Agent({
  keepAlive: false,
  maxSockets: 64,
});

/** CRA dies when http-proxy emits unhandled socket ECONNRESET; swallow only those. */
if (!global.__waniDevProxyGuardInstalled) {
  global.__waniDevProxyGuardInstalled = true;
  process.on('uncaughtException', (err) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
      console.warn('[dev-proxy] ignored uncaught', err.code);
      return;
    }
    console.error(err);
    process.exit(1);
  });
}

function logProxyIssue(label, err) {
  console.warn(`[dev-proxy] ${label}:`, err?.code || err?.message || err);
}

function proxyOnError(err, _req, res) {
  logProxyIssue('proxy error', err);
  if (res.writeHead && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
  }
  if (res.end) res.end('Dev proxy: backend unavailable');
}

function swallowSocketError(label) {
  return (err) => {
    if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
      logProxyIssue(label, err);
      return;
    }
    logProxyIssue(label, err);
  };
}

const sharedProxyOptions = {
  target,
  changeOrigin: true,
  agent: noKeepAliveAgent,
  on: {
    error: proxyOnError,
    proxyReq(proxyReq) {
      proxyReq.on('error', swallowSocketError('upstream socket'));
    },
    proxyRes(proxyRes, _req, res) {
      proxyRes.on('error', swallowSocketError('upstream response'));
      res.on('error', swallowSocketError('client response'));
    },
  },
};

/**
 * Proxy /api so browser URLs like http://192.168.29.209:3000/api/... hit Nest
 * via this dev server (same-origin). Axios uses `/api` in development.
 */
module.exports = function setupProxy(app) {
  app.use((req, res, next) => {
    req.socket?.on?.('error', swallowSocketError('client socket'));
    res.on('error', swallowSocketError('response stream'));
    next();
  });

  // REST: fail within 15s if Nest is wedged/unreachable (no infinite hang).
  app.use(
    '/api',
    createProxyMiddleware({
      ...sharedProxyOptions,
      timeout: 15_000,
      proxyTimeout: 15_000,
    }),
  );

  // Socket.IO needs long-lived upgrades; do not apply the short REST timeouts.
  app.use(
    '/socket.io',
    createProxyMiddleware({
      ...sharedProxyOptions,
      ws: true,
    }),
  );
};
