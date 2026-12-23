const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const out = __dirname;
const logo = path.join(__dirname, '../../public/icons/icon-512x512.png');

async function main() {
  fs.mkdirSync(out, { recursive: true });

  await sharp(logo).resize(512, 512, { fit: 'cover' }).png().toFile(path.join(out, 'app-icon-512.png'));

  const logoResized = await sharp(logo)
    .resize(220, 220, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const featureSvg = Buffer.from(`<svg width="1024" height="500" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#3D0F1A"/>
        <stop offset="100%" stop-color="#6B1E2E"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="500" fill="url(#g)"/>
    <circle cx="820" cy="120" r="180" fill="#FBF7F2" fill-opacity="0.06"/>
    <circle cx="900" cy="400" r="140" fill="#FBF7F2" fill-opacity="0.05"/>
    <text x="80" y="210" font-family="Georgia, serif" font-size="64" fill="#FBF7F2" font-weight="700">Wani Connect</text>
    <text x="80" y="270" font-family="Arial, sans-serif" font-size="28" fill="#F5E6D3">Where Traditions Meet True Connections</text>
    <text x="80" y="340" font-family="Arial, sans-serif" font-size="22" fill="#E8D5C4">Community matrimony · Biodata · Kundali · Chat</text>
  </svg>`);

  await sharp(featureSvg)
    .composite([{ input: logoResized, left: 740, top: 140 }])
    .png()
    .toFile(path.join(out, 'feature-graphic-1024x500.png'));

  const screens = [
    { file: 'phone-1-home.png', title: 'Find your match', line1: 'Discover compatible profiles', line2: 'in the Wani community' },
    { file: 'phone-2-biodata.png', title: 'Biodata made simple', line1: 'Upload, review, and share', line2: 'your profile details' },
    { file: 'phone-3-kundali.png', title: 'Kundali insights', line1: 'Cultural matching with', line2: 'privacy-first chat' },
  ];

  for (const s of screens) {
    const iconSmall = await sharp(logo).resize(160, 160).png().toBuffer();
    const phoneSvg = Buffer.from(`<svg width="1080" height="1920" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#3D0F1A"/>
          <stop offset="50%" stop-color="#5A1830"/>
          <stop offset="100%" stop-color="#FBF7F2"/>
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#bg)"/>
      <rect x="90" y="260" width="900" height="1400" rx="48" fill="#FFFFFF"/>
      <text x="540" y="700" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="58" fill="#3D0F1A">${s.title}</text>
      <text x="540" y="780" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#6B4A52">${s.line1}</text>
      <text x="540" y="830" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#6B4A52">${s.line2}</text>
      <text x="540" y="1500" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="42" fill="#3D0F1A">Wani Connect</text>
      <text x="540" y="1560" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#8A6570">waniconnect.com</text>
    </svg>`);
    await sharp(phoneSvg)
      .composite([{ input: iconSmall, left: 460, top: 420 }])
      .png()
      .toFile(path.join(out, s.file));
  }

  for (const [src, dest7, dest10] of [
    ['phone-1-home.png', 'tablet7-1.png', 'tablet10-1.png'],
    ['phone-2-biodata.png', 'tablet7-2.png', 'tablet10-2.png'],
  ]) {
    await sharp(path.join(out, src)).resize(1200, 1920, { fit: 'cover' }).png().toFile(path.join(out, dest7));
    await sharp(path.join(out, src)).resize(1600, 2560, { fit: 'cover' }).png().toFile(path.join(out, dest10));
  }

  for (const f of fs.readdirSync(out).filter((n) => n.endsWith('.png'))) {
    console.log(f, fs.statSync(path.join(out, f)).size);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
