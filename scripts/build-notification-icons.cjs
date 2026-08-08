/**
 * Build notification icons from public/app_logo.png.
 * Color assets = left/site identity. Mono badge = Android status-bar
 * (opaque color badges become blank pink/magenta squares).
 */
const path = require('path');
const sharp = require('sharp');

async function main() {
  const root = path.resolve(__dirname, '..');
  const src = path.join(root, 'public', 'app_logo.png');

  async function saveColor(size, outRel) {
    const out = path.join(root, outRel);
    await sharp(src)
      .resize(size, size, { fit: 'contain', background: { r: 8, g: 8, b: 8, alpha: 1 } })
      .png()
      .toFile(out);
    console.log('color', outRel);
  }

  async function saveMono(size, outRel) {
    const out = path.join(root, outRel);
    // White silhouette on transparent — required for Android notification badges.
    await sharp(src)
      .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
      .then(async ({ data, info }) => {
        for (let i = 0; i < data.length; i += 4) {
          const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          if (lum > 30) {
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
            data[i + 3] = 255;
          } else {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
            data[i + 3] = 0;
          }
        }
        await sharp(data, {
          raw: { width: info.width, height: info.height, channels: 4 },
        })
          .png()
          .toFile(out);
      });
    console.log('mono', outRel);
  }

  await saveColor(192, 'public/icons/notification-brand-192.png');
  await saveColor(192, 'public/icons/icon-192x192.png');
  await saveColor(512, 'public/icons/icon-512x512.png');
  await saveColor(96, 'public/icons/icon-96x96.png');
  await saveColor(180, 'public/brand-favicon.png');
  await saveColor(192, 'public/notification-app-logo.png');
  await saveMono(96, 'public/icons/notification-badge-96.png');

  for (const [name, size] of [
    ['mdpi', 48],
    ['hdpi', 72],
    ['xhdpi', 96],
    ['xxhdpi', 144],
    ['xxxhdpi', 192],
  ]) {
    await saveMono(size, `android-twa/app/src/main/res/drawable-${name}/ic_notification_icon.png`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
