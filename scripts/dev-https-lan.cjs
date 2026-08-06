const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const root = path.join(__dirname, "..");
const cert = path.join(root, ".cert", "cert.pem");
const key = path.join(root, ".cert", "key.pem");
if (!fs.existsSync(cert) || !fs.existsSync(key)) {
  console.error("Missing .cert certs");
  process.exit(1);
}
const children = [];
function shutdown(code) {
  for (const c of children) { try { c.kill(); } catch {} }
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

const craEnv = { ...process.env, BROWSER: "none", HOST: "0.0.0.0", PORT: "3000", DANGEROUSLY_DISABLE_HOST_CHECK: "true" };
delete craEnv.HTTPS;
delete craEnv.SSL_CRT_FILE;
delete craEnv.SSL_KEY_FILE;

const cra = spawn("cmd.exe", ["/c", "npm run start:lan"], { cwd: root, env: craEnv, stdio: "inherit" });
children.push(cra);
cra.on("exit", (code) => { console.log("[cra] exited", code); shutdown(code || 0); });

setTimeout(() => {
  const proxyEnv = { ...process.env, SSL_CRT_FILE: cert, SSL_KEY_FILE: key, DEV_HTTPS_PORT: "3443", DEV_HTTPS_TARGET: "http://127.0.0.1:3000" };
  const proxy = spawn(process.execPath, [path.join(__dirname, "dev-https-proxy.cjs")], { cwd: root, env: proxyEnv, stdio: "inherit" });
  children.push(proxy);
  proxy.on("exit", (code) => { console.log("[proxy] exited", code); shutdown(code || 0); });
}, 4000);

console.log("PC:    https://127.0.0.1:3443");
console.log("Phone: https://<lan-ip>:3443 (accept cert warning)");
