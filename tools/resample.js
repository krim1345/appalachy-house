/* Photograph pipeline.

   The originals in images/_source/ are small — 640 to 1024 px on the long edge —
   and the site uses them full-bleed. Left to the browser they get bilinear-
   upscaled and go soft. This re-renders each one with a Lanczos-3 kernel and an
   unsharp mask, which does not invent detail but does hold the edges together
   at the size they are actually displayed.

   Reads from images/_source/, writes to images/. Safe to run repeatedly.

     npm install sharp
     node tools/resample.js */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'images');
const SRC = path.join(DIR, '_source');

// long-edge ceiling; 2x native below that
const CAP = 2000;

// how hard to bite. sigma is the radius, m2 the strength on edges — raise m2 to
// crisp up further, but watch the foliage: the source files are already
// compressed and it will start pulling the JPEG blocks out of the shadows.
const SHARPEN = { sigma: 1.1, m1: 0.5, m2: 1.9, x1: 2.4, y2: 12, y3: 18 };

(async () => {
  if (!fs.existsSync(SRC)) {
    console.error('No images/_source/ — nothing to resample from.');
    process.exit(1);
  }

  const files = fs.readdirSync(SRC).filter((f) => /\.jpe?g$/i.test(f));
  const report = [];

  for (const file of files) {
    const from = path.join(SRC, file);
    const meta = await sharp(from).metadata();
    const scale = Math.min(2, CAP / Math.max(meta.width, meta.height));
    const w = Math.round(meta.width * scale);
    const h = Math.round(meta.height * scale);

    const buf = await sharp(from)
      .resize(w, h, { kernel: sharp.kernel.lanczos3, fit: 'fill' })
      .sharpen(SHARPEN)
      .jpeg({ quality: 80, mozjpeg: true, progressive: true })
      .toBuffer();

    fs.writeFileSync(path.join(DIR, file), buf);
    report.push(
      `${file.padEnd(20)} ${meta.width}x${meta.height} → ${w}x${h}  ${(buf.length / 1024).toFixed(0)} KB`
    );
  }

  console.log(report.join('\n'));
  console.log(`\n${report.length} plates rendered.`);
})();
