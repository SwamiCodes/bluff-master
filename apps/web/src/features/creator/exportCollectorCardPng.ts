import QRCode from 'qrcode';
import { SUIT_PATHS } from '../cards';
import type { CollectorCardEntry } from './collectorDeck';

const CARD_W = 1080;
const CARD_H = 1512; // Exact 5:7 Retina 3x print/share resolution

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSuitPath(
  ctx: CanvasRenderingContext2D,
  suit: CollectorCardEntry['suit'],
  cx: number,
  cy: number,
  size: number,
  fill: string,
): void {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const scale = size / 24;
  ctx.scale(scale, scale);
  if (fill === 'foil') {
    const localFoil = ctx.createLinearGradient(0, 0, 24, 24);
    localFoil.addColorStop(0, '#8C6939');
    localFoil.addColorStop(0.26, '#F0D69E');
    localFoil.addColorStop(0.52, '#D6B77B');
    localFoil.addColorStop(0.78, '#B18D51');
    localFoil.addColorStop(1, '#F0D69E');
    ctx.fillStyle = localFoil;
  } else {
    ctx.fillStyle = fill;
  }
  ctx.fill(new Path2D(SUIT_PATHS[suit]));
  ctx.restore();
}

function drawFounderEmblemCanvas(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
): void {
  // Maps the exact 200x154 FounderEmblem vector geometry cleanly onto 1080x1512 canvas
  const scale = 2.45;
  ctx.save();
  ctx.translate(centerX - 100 * scale, centerY - 82 * scale);
  ctx.scale(scale, scale);

  const crownGrad = ctx.createLinearGradient(76, 6, 124, 34);
  crownGrad.addColorStop(0, '#B89457');
  crownGrad.addColorStop(0.4, '#F0D69E');
  crownGrad.addColorStop(0.72, '#D6B77B');
  crownGrad.addColorStop(1, '#F0D69E');

  const laurelGrad = ctx.createLinearGradient(0, 140, 0, 50);
  laurelGrad.addColorStop(0, '#9A7742');
  laurelGrad.addColorStop(0.5, '#D6B77B');
  laurelGrad.addColorStop(1, '#F0D69E');

  // 1. Crown perched cleanly above medallion
  ctx.save();
  ctx.translate(100, 14);
  ctx.fillStyle = crownGrad;
  ctx.strokeStyle = '#F0D69E';
  ctx.lineWidth = 0.6;
  const crownBody = new Path2D('M -21 16 L -24 2 L -11 9 L 0 -5 L 11 9 L 24 2 L 21 16 Z');
  ctx.fill(crownBody);
  ctx.stroke(crownBody);
  drawRoundedRect(ctx, -21, 18.5, 42, 3.2, 1.6);
  ctx.fill();
  ctx.fillStyle = '#F0D69E';
  for (const [px, py, pr] of [
    [-24, 0, 2.2],
    [0, -7.5, 2.8],
    [24, 0, 2.2],
  ] as const) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Symmetrical Left & Right Laurel Branches
  const leftLeaves = [
    { x: 52, y: 129, rot: 46, s: 0.78 },
    { x: 43, y: 117, rot: 32, s: 0.9 },
    { x: 37, y: 103, rot: 18, s: 0.98 },
    { x: 35, y: 88, rot: 4, s: 1.0 },
    { x: 38, y: 73, rot: -12, s: 0.92 },
    { x: 44, y: 60, rot: -28, s: 0.8 },
  ];
  const leafPath = new Path2D('M 0 0 C -5 -4 -6 -11 0 -16 C 6 -11 5 -4 0 0 Z');
  const stemPath = new Path2D('M 65 138 C 40 124 34 86 46 57');

  const drawSide = (mirrored: boolean) => {
    ctx.save();
    if (mirrored) {
      ctx.translate(200, 0);
      ctx.scale(-1, 1);
    }
    ctx.strokeStyle = 'rgba(184, 148, 87, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.stroke(stemPath);
    ctx.fillStyle = laurelGrad;
    for (const leaf of leftLeaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate((leaf.rot * Math.PI) / 180);
      ctx.scale(leaf.s, leaf.s);
      ctx.fill(leafPath);
      ctx.restore();
    }
    ctx.restore();
  };
  drawSide(false);
  drawSide(true);

  // Bottom wreath diamond tie
  ctx.fillStyle = 'rgba(214, 183, 123, 0.9)';
  ctx.fill(new Path2D('M 100 144 L 104 148 L 100 152 L 96 148 Z'));

  // 3. Center Royal Medallion + Embossed Foil Spade
  ctx.beginPath();
  ctx.arc(100, 94, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#0A2117';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#D6B77B';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(100, 94, 39.5, 0, Math.PI * 2);
  ctx.setLineDash([2, 4.5]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(214, 183, 123, 0.72)';
  ctx.stroke();
  ctx.restore();

  drawSuitPath(ctx, 'spades', 100, 94, 52, 'foil');
  ctx.restore();
}

function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  trackingPx: number,
): void {
  if (trackingPx <= 0) {
    ctx.fillText(text, cx, y);
    return;
  }
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);
  let cursor = cx - totalWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    const w = widths[i] ?? 0;
    if (ch !== undefined) {
      ctx.fillText(ch, cursor, y);
    }
    cursor += w + trackingPx;
  }
  ctx.textAlign = prevAlign;
}

/**
 * Renders any Collector's Edition card onto an offscreen 1080x1512 (3x Retina 5:7)
 * lossless PNG canvas — including the Royal Emerald Founder Edition (Crowned Spade + Laurel)
 * and House Series scannable QR cards.
 */
export async function downloadCollectorCardPng(card: CollectorCardEntry): Promise<void> {
  if (typeof document === 'undefined') return;

  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly with system fallback fonts if font loading fails offline
    }
  }

  const isFounder = card.tier === 'founder';
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Warm Ivory Card Stock Outer Border
  const ivoryGrad = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  ivoryGrad.addColorStop(0, '#FFFDF3');
  if (isFounder) {
    ivoryGrad.addColorStop(0.48, '#F2E6C8');
    ivoryGrad.addColorStop(1, '#DFC896');
  } else {
    ivoryGrad.addColorStop(1, '#E2D2AA');
  }
  drawRoundedRect(ctx, 0, 0, CARD_W, CARD_H, 50);
  ctx.fillStyle = ivoryGrad;
  ctx.fill();

  // 2. Inner Deep Emerald Radial Felt Face
  const pad = Math.round(CARD_W * 0.021);
  const fx = pad;
  const fy = pad;
  const fw = CARD_W - pad * 2;
  const fh = CARD_H - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, fx, fy, fw, fh, 38);
  ctx.clip();

  const feltGrad = isFounder
    ? ctx.createRadialGradient(
        CARD_W * 0.5,
        CARD_H * 0.28,
        30,
        CARD_W * 0.5,
        CARD_H * 0.42,
        CARD_H * 0.7,
      )
    : ctx.createRadialGradient(
        CARD_W * 0.5,
        CARD_H * 0.34,
        30,
        CARD_W * 0.5,
        CARD_H * 0.45,
        CARD_H * 0.68,
      );

  if (isFounder) {
    feltGrad.addColorStop(0, '#1E5B40');
    feltGrad.addColorStop(0.42, '#123D2A');
    feltGrad.addColorStop(1, '#0D2B1E');
  } else {
    feltGrad.addColorStop(0, '#205A40');
    feltGrad.addColorStop(0.72, '#102E22');
    feltGrad.addColorStop(1, '#0B2118');
  }
  ctx.fillStyle = feltGrad;
  ctx.fillRect(fx, fy, fw, fh);

  // Subtle Engraved Diamond Lattice Pattern
  ctx.strokeStyle = 'rgba(214, 183, 123, 0.10)';
  ctx.lineWidth = 1.4;
  const tile = 54;
  ctx.beginPath();
  for (let y = fy - tile; y <= fy + fh + tile; y += tile) {
    for (let x = fx - tile; x <= fx + fw + tile; x += tile) {
      ctx.moveTo(x + tile / 2, y);
      ctx.lineTo(x + tile, y + tile / 2);
      ctx.lineTo(x + tile / 2, y + tile);
      ctx.lineTo(x, y + tile / 2);
      ctx.closePath();
    }
  }
  ctx.stroke();
  ctx.restore();

  // Emerald face rim
  drawRoundedRect(ctx, fx, fy, fw, fh, 38);
  ctx.strokeStyle = isFounder ? '#C8A563' : '#A98950';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 3. Double Gold Ornamental Frames + Founder Corner Filigree
  const outerInset = Math.round(fw * 0.024);
  drawRoundedRect(
    ctx,
    fx + outerInset,
    fy + outerInset,
    fw - outerInset * 2,
    fh - outerInset * 2,
    28,
  );
  ctx.strokeStyle = isFounder ? 'rgba(214, 183, 123, 0.95)' : 'rgba(214, 183, 123, 0.85)';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  const innerInset = Math.round(fw * 0.04);
  drawRoundedRect(
    ctx,
    fx + innerInset,
    fy + innerInset,
    fw - innerInset * 2,
    fh - innerInset * 2,
    22,
  );
  ctx.strokeStyle = isFounder ? 'rgba(214, 183, 123, 0.42)' : 'rgba(214, 183, 123, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Metallic Foil Gradient (5-stop brushed champagne gold)
  const foilGrad = ctx.createLinearGradient(CARD_W * 0.2, 0, CARD_W * 0.8, CARD_H);
  foilGrad.addColorStop(0, '#8C6939');
  foilGrad.addColorStop(0.24, '#F0D69E');
  foilGrad.addColorStop(0.48, '#D6B77B');
  foilGrad.addColorStop(0.76, '#B18D51');
  foilGrad.addColorStop(1, '#F0D69E');

  // 4. Mirrored Corner Indices (Top-Left + Rotated 180deg Bottom-Right)
  const drawCornerIndex = (rotated: boolean) => {
    ctx.save();
    if (rotated) {
      ctx.translate(CARD_W, CARD_H);
      ctx.rotate(Math.PI);
    }
    const cx = fx + fw * 0.088;
    const topY = fy + fh * 0.066;
    ctx.fillStyle = '#F0D69E';
    ctx.font = '700 72px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(card.rank, cx, topY);
    drawSuitPath(ctx, card.suit, cx, topY + 102, 52, '#F0D69E');
    ctx.restore();
  };
  drawCornerIndex(false);
  drawCornerIndex(true);

  const centerX = CARD_W / 2;
  const contentTop = fy + fh * 0.066;
  const contentBottom = fy + fh * (1 - 0.066);

  // 5. Top Wordmark, Edition Header & Diamond Divider (top-aligned with corner rank)
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillStyle = isFounder ? '#F0D69E' : '#D6B77B';
  ctx.font = `${isFounder ? '700' : '600'} 32px "Plus Jakarta Sans", Arial, sans-serif`;
  drawTrackedCenteredText(ctx, 'BLUFF MASTER', centerX, contentTop, 7);

  ctx.fillStyle = isFounder ? '#D6B77B' : '#A9BCB0';
  ctx.font = '600 26px "Plus Jakarta Sans", Arial, sans-serif';
  drawTrackedCenteredText(ctx, card.editionLabel, centerX, contentTop + 48, 4.8);

  const divY = contentTop + 106;
  ctx.strokeStyle = isFounder ? 'rgba(214, 183, 123, 0.6)' : 'rgba(214, 183, 123, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 260, divY);
  ctx.lineTo(centerX - 24, divY);
  ctx.moveTo(centerX + 24, divY);
  ctx.lineTo(centerX + 260, divY);
  ctx.stroke();

  ctx.save();
  ctx.translate(centerX, divY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isFounder ? '#F0D69E' : '#D6B77B';
  ctx.fillRect(-9, -9, 18, 18);
  ctx.restore();

  // 6. Center Emblem (Crowned Spade Laurel for Founder vs Single Suit Medallion for House)
  if (isFounder) {
    drawFounderEmblemCanvas(ctx, centerX, fy + fh * 0.285);
  } else {
    const medY = fy + fh * 0.285;
    const medR = 128;
    ctx.beginPath();
    ctx.arc(centerX, medY, medR, 0, Math.PI * 2);
    ctx.fillStyle = '#0C2117';
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#D6B77B';
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, medY, medR - 22, 0, Math.PI * 2);
    ctx.setLineDash([7, 11]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(214, 183, 123, 0.65)';
    ctx.stroke();
    ctx.restore();

    drawSuitPath(ctx, card.suit, centerX, medY, 146, 'foil');
  }

  // 7. Identity Block
  const nameY = fy + fh * (isFounder ? 0.448 : 0.43);
  ctx.textBaseline = 'top';
  ctx.fillStyle = foilGrad;
  ctx.font = `700 ${isFounder ? 120 : 112}px "Cinzel", Georgia, serif`;
  drawTrackedCenteredText(ctx, card.name.toUpperCase(), centerX, nameY, isFounder ? 18 : 14);

  ctx.fillStyle = isFounder ? '#E3E7D8' : '#D9DCCB';
  ctx.font = '400 38px "JetBrains Mono", monospace';
  ctx.fillText(card.handle, centerX, nameY + (isFounder ? 132 : 128));

  ctx.fillStyle = isFounder ? '#F0D69E' : '#D6B77B';
  ctx.font = '700 33px "Plus Jakarta Sans", Arial, sans-serif';
  drawTrackedCenteredText(
    ctx,
    card.role.toUpperCase(),
    centerX,
    nameY + (isFounder ? 188 : 186),
    6,
  );

  // 8. Mid Hairline + Tagline
  const midRuleY = fy + fh * (isFounder ? 0.612 : 0.582);
  ctx.strokeStyle = isFounder ? 'rgba(214, 183, 123, 0.45)' : 'rgba(214, 183, 123, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 270, midRuleY);
  ctx.lineTo(centerX + 270, midRuleY);
  ctx.stroke();

  ctx.fillStyle = '#FFFDF3';
  ctx.font = '500 40px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(card.taglineLines[0], centerX, midRuleY + 24);
  ctx.fillText(card.taglineLines[1], centerX, midRuleY + 74);

  // 9. Action Footer (Scannable QR Block OR Link Pills)
  if (card.footerAction.kind === 'qr') {
    const qrBoxSize = 192;
    const qrY = fy + fh * 0.704;
    const qrX = centerX - qrBoxSize / 2;

    drawRoundedRect(ctx, qrX - 14, qrY - 14, qrBoxSize + 28, qrBoxSize + 28, 20);
    ctx.fillStyle = '#FFFDF3';
    ctx.fill();
    ctx.strokeStyle = '#D6B77B';
    ctx.lineWidth = 4;
    ctx.stroke();

    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, card.footerAction.url, {
      width: qrBoxSize,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B1412', light: '#FFFDF3' },
    });
    ctx.drawImage(qrCanvas, qrX, qrY, qrBoxSize, qrBoxSize);

    ctx.fillStyle = '#D9DCCB';
    ctx.font = '500 28px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(card.footerAction.caption, centerX, qrY + qrBoxSize + 26);
  } else {
    const btnW = 356;
    const btnH = 112;
    const gap = 30;
    const startX = centerX - btnW - gap / 2;
    const btnY = fy + fh * 0.748;

    card.footerAction.links.forEach((link, idx) => {
      const bx = startX + idx * (btnW + gap);
      const isGold = link.variant === 'gold';
      drawRoundedRect(ctx, bx, btnY, btnW, btnH, 18);
      if (isGold) {
        const btnGrad = ctx.createLinearGradient(bx, btnY, bx + btnW, btnY + btnH);
        btnGrad.addColorStop(0, '#F0D69E');
        btnGrad.addColorStop(0.55, '#D6B77B');
        btnGrad.addColorStop(1, '#C19B58');
        ctx.fillStyle = btnGrad;
      } else {
        ctx.fillStyle = '#0D2B1E';
      }
      ctx.fill();
      ctx.strokeStyle = isGold ? '#F5E0B0' : '#D6B77B';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = isGold ? '#0B1412' : '#F0D69E';
      ctx.font = '600 38px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${link.label} ↗`, bx + btnW / 2, btnY + btnH / 2 + 2);
    });
    ctx.textBaseline = 'top';
  }

  // 10. Bottom Rule + Edition Series Footer (bottom-aligned with bottom-right corner rank)
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = isFounder ? '#D6B77B' : '#B6AE91';
  ctx.font = `${isFounder ? '500' : '400'} 28px "JetBrains Mono", monospace`;
  drawTrackedCenteredText(ctx, card.seriesLabel.toUpperCase(), centerX, contentBottom, 4.4);

  ctx.strokeStyle = isFounder ? 'rgba(214, 183, 123, 0.45)' : 'rgba(214, 183, 123, 0.32)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 205, contentBottom - 46);
  ctx.lineTo(centerX + 205, contentBottom - 46);
  ctx.stroke();

  // Trigger lossless PNG download
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png');
  });
  if (!blob) return;

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `${card.fileSlug}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1_500);
}
