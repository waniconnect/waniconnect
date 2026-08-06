const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const dir = __dirname;
const lan = process.argv[2] || '127.0.0.1';

function tryOpenSsl() {
  execSync('openssl version', { stdio: 'pipe' });
  const conf = [
    '[req]',
    'distinguished_name=req_distinguished_name',
    'x509_extensions = v3_req',
    'prompt = no',
    '[req_distinguished_name]',
    'CN = localhost',
    '[v3_req]',
    'keyUsage = keyEncipherment, dataEncipherment',
    'extendedKeyUsage = serverAuth',
    'subjectAltName = @alt_names',
    '[alt_names]',
    'DNS.1 = localhost',
    'IP.1 = 127.0.0.1',
    `IP.2 = ${lan}`,
  ].join('\n');
  fs.writeFileSync(path.join(dir, 'openssl.cnf'), conf);
  execSync(
    `openssl req -x509 -newkey rsa:2048 -nodes -keyout "${path.join(dir, 'key.pem')}" -out "${path.join(dir, 'cert.pem')}" -days 825 -config "${path.join(dir, 'openssl.cnf')}"`,
    { stdio: 'inherit' },
  );
  console.log('openssl certs ok');
}

function trySelfSigned() {
  const selfsigned = require('selfsigned');
  const pems = selfsigned.generate([{ name: 'commonName', value: 'localhost' }], {
    days: 825,
    keySize: 2048,
    algorithm: 'sha256',
    extensions: [
      {
        name: 'subjectAltName',
        altNames: [
          { type: 2, value: 'localhost' },
          { type: 7, ip: '127.0.0.1' },
          { type: 7, ip: lan },
        ],
      },
    ],
  });
  fs.writeFileSync(path.join(dir, 'key.pem'), pems.private);
  fs.writeFileSync(path.join(dir, 'cert.pem'), pems.cert);
  console.log('selfsigned certs ok');
}

try {
  tryOpenSsl();
} catch {
  try {
    trySelfSigned();
  } catch (e) {
    console.error('cert gen failed:', e.message);
    process.exit(1);
  }
}
