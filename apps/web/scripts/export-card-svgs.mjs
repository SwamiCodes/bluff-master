import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(WEB_ROOT, 'public', 'assets', 'cards', 'v1');
const FACES_DIR = path.join(OUT_DIR, 'faces');

function normalizeSvgMarkup(rawSvg, stableIdPrefix) {
  let idCounter = 0;
  const idMap = new Map();
  let svg = rawSvg.replace(/id="([^"]+)"/g, (_, orig) => {
    idCounter += 1;
    const next = `${stableIdPrefix}-${idCounter}`;
    idMap.set(orig, next);
    return `id="${next}"`;
  });
  for (const [orig, next] of idMap.entries()) {
    svg = svg.replaceAll(`url(#${orig})`, `url(#${next})`);
  }
  if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) {
    svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  }
  return `${svg}\n`;
}

async function main() {
  fs.mkdirSync(FACES_DIR, { recursive: true });

  const server = await createServer({
    root: WEB_ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const cardsMod = await server.ssrLoadModule('/src/features/cards/index.ts');
    const { CardFaceSvg, CardBackSvg, DECK_52, APPROVED_TYPOGRAPHY_STUDY } = cardsMod;

    const facesManifest = {};
    let totalFaceBytes = 0;

    for (const face of DECK_52) {
      const markup = renderToStaticMarkup(
        React.createElement(CardFaceSvg, {
          rank: face.rank,
          suit: face.suit,
          study: APPROVED_TYPOGRAPHY_STUDY,
          className: undefined,
        }),
      );
      const finalSvg = normalizeSvgMarkup(markup, `fa-${face.rank.toLowerCase()}-${face.suit}`);
      const filename = `${face.rank}-${face.suit}.svg`;
      const outPath = path.join(FACES_DIR, filename);
      fs.writeFileSync(outPath, finalSvg, 'utf8');
      const bytes = Buffer.byteLength(finalSvg, 'utf8');
      totalFaceBytes += bytes;

      facesManifest[face.key] = {
        rank: face.rank,
        suit: face.suit,
        category: face.category,
        path: `/assets/cards/v1/faces/${filename}`,
        bytes,
      };
    }

    const backMarkup = renderToStaticMarkup(
      React.createElement(CardBackSvg, { className: undefined }),
    );
    const backSvg = normalizeSvgMarkup(backMarkup, 'fa-back');
    const backPath = path.join(OUT_DIR, 'back.svg');
    fs.writeFileSync(backPath, backSvg, 'utf8');
    const backBytes = Buffer.byteLength(backSvg, 'utf8');

    const manifest = {
      version: 'v1',
      status: 'm1_complete_final_deck',
      license: 'Original Free Arena artwork — see LICENSES.md',
      viewBox: '0 0 150 210',
      approvedTypography: APPROVED_TYPOGRAPHY_STUDY,
      fullDeckGenerated: true,
      faceCount: DECK_52.length,
      courtCount: 12,
      totalFaceBytes,
      back: {
        path: '/assets/cards/v1/back.svg',
        bytes: backBytes,
      },
      faces: facesManifest,
    };

    fs.writeFileSync(
      path.join(OUT_DIR, 'manifest.json'),
      `${JSON.stringify(manifest, null, 2)}\n`,
      'utf8',
    );

    console.log(
      `Exported ${DECK_52.length} SVG faces (${totalFaceBytes} bytes) + back.svg (${backBytes} bytes) + manifest.json`,
    );
  } finally {
    await server.close();
  }
}

await main();
