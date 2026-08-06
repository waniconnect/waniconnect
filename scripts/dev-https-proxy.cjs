/**
 * HTTPS reverse proxy for CRA LAN testing.
 * Forwards https://0.0.0.0:PORT → http://127.0.0.1:TARGET (webpack-dev-server).
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const httpProxy = require('http-proxy');

const root = path.join(__dirname, '..');
const cert = process.env.SSL_CRT_FILE || path.join(root, '.cert', 'cert.pem');
const key = process.env.SSL_KEY_FILE || path.join(root, '.cert', 'key.pem');
const listenPort = Number(process.env.DEV_HTTPS_PORT || 3443);
const target = process.env.DEV_HTTPS_TARGET || 'http://127.0.0.1:3000';

const proxy = httpProxy.createProxyServer({
  target,
  ws: true,
  xfwd: true,
  changeOrigin: true,
});

proxy.on('error', (err, _req, res) => {
  console.error('[https-proxy]', err.code || err.message);
  if (res && !res.headersSent && typeof res.writeHead === 'function') {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('HTTPS proxy: upstream unavailable');
  }
});

const server = https.createServer(
  {
    key: fs.readFileSync(key),
    cert: fs.readFileSync(cert),
  },
  (req, res) => {
    proxy.web(req, res);
  },
);

server.on('upgrade', (req, socket, head) => {
  proxy.ws(req, socket, head);
});

server.listen(listenPort, '0.0.0.0', () => {
  console.log(`[https-proxy] https://0.0.0.0:${listenPort} → ${target}`);
});
