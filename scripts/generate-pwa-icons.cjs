const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SOURCE = path.join(__dirname, '..', 'public', 'brand-logo-mark.png');
const OUT_DIR = path.join(__dirname, '..', 'public', 'icons');

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];
const MASKABLE_SIZES = [192, 512];
const MASKABLE_BG = '#721C2E';
const MASKABLE_PADDING = 0.2; // 20% safe zone padding

async function main() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  const source = sharp(SOURCE);
  const meta = await source.metadata();
  console.log(`Source: ${meta.width}x${meta.height} (${meta.format})`);

  for (const size of SIZES) {
    const out = path.join(OUT_DIR, `icon-${size}x${size}.png`);
    await sharp(SOURCE)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(out);
    console.log(`  ✓ ${size}x${size}`);
  }

  for (const size of MASKABLE_SIZES) {
    const out = path.join(OUT_DIR, `icon-maskable-${size}x${size}.png`);
    const innerSize = Math.round(size * (1 - MASKABLE_PADDING * 2));
    const logoBuffer = await sharp(SOURCE)
      .resize(innerSize, innerSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();

    await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: MASKABLE_BG,
      },
    })
      .composite([{
        input: logoBuffer,
        gravity: 'centre',
      }])
      .png()
      .toFile(out);
    console.log(`  ✓ maskable ${size}x${size}`);
  }

  console.log('\nDone! Icons written to public/icons/');
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
