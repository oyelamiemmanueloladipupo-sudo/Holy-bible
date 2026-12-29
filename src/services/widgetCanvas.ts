import type {WidgetSize, WidgetStyle} from '../types';

export interface WidgetExportOptions {
  size: WidgetSize;
  style: WidgetStyle;
  language: 'en' | 'yo' | 'parallel';
  reference: string;
  enText: string;
  yoText: string;
  planProgressLabel?: string;
}

export function exportWidgetToPng(opts: WidgetExportOptions): void {
  const dimensions: Record<WidgetSize, {w: number; h: number}> = {
    small: {w: 720, h: 720},
    medium: {w: 1200, h: 600},
    large: {w: 1200, h: 900},
  };
  const {w, h} = dimensions[opts.size];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Rounded clip for widget aesthetic
  const r = 56;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.clip();

  // Background style palette
  let textColor = '#FAF9F6';
  let mutedColor = 'rgba(250, 249, 246, 0.72)';
  let accentColor = '#D4AF6A';

  if (opts.style === 'slate') {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#161B26');
    grad.addColorStop(1, '#222B3D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (opts.style === 'ivory') {
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E5DEC9';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    textColor = '#1C1917';
    mutedColor = '#6B655D';
    accentColor = '#263B59';
  } else if (opts.style === 'dawn') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1E2D45');
    grad.addColorStop(0.62, '#47556B');
    grad.addColorStop(1, '#B38E5D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#2A2318');
    grad.addColorStop(1, '#4E3D22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    accentColor = '#E7C883';
  }

  const pad = opts.size === 'small' ? 68 : 88;
  const maxWidth = w - pad * 2;

  // Header label
  ctx.fillStyle = accentColor;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HOLY BIBLE KJV  ·  VERSE OF THE DAY', pad, pad + 18);

  // Subtle divider
  ctx.fillStyle = opts.style === 'ivory' ? 'rgba(28,25,23,0.12)' : 'rgba(255,255,255,0.18)';
  ctx.fillRect(pad, pad + 44, 68, 3);

  // Text wrapping helper
  const wrapText = (text: string, font: string, maxW: number): string[] => {
    ctx.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  let cursorY = pad + 128;

  if (opts.language === 'en' || opts.language === 'parallel') {
    const fontSize = opts.size === 'small' ? 38 : opts.language === 'parallel' ? 34 : 44;
    const font = `500 ${fontSize}px "Lora", Georgia, serif`;
    const lines = wrapText(`“${opts.enText}”`, font, maxWidth).slice(0, opts.size === 'small' ? 7 : 5);
    ctx.fillStyle = textColor;
    ctx.font = font;
    for (const line of lines) {
      ctx.fillText(line, pad, cursorY);
      cursorY += fontSize * 1.42;
    }
  }

  if (opts.language === 'yo' || opts.language === 'parallel') {
    if (opts.language === 'parallel') cursorY += 18;
    const fontSize = opts.size === 'small' ? 34 : opts.language === 'parallel' ? 28 : 42;
    const font = `italic 400 ${fontSize}px "Lora", Georgia, serif`;
    const lines = wrapText(
      opts.language === 'yo' ? `“${opts.yoText}”` : opts.yoText,
      font,
      maxWidth
    ).slice(0, opts.language === 'parallel' ? 4 : 6);
    ctx.fillStyle = opts.language === 'parallel' ? mutedColor : textColor;
    ctx.font = font;
    for (const line of lines) {
      ctx.fillText(line, pad, cursorY);
      cursorY += fontSize * 1.42;
    }
  }

  // Footer reference
  ctx.fillStyle = accentColor;
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(opts.reference, pad, h - pad + 6);

  if (opts.planProgressLabel && opts.size === 'large') {
    ctx.fillStyle = mutedColor;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(opts.planProgressLabel, pad, h - pad + 44);
  }

  // Download PNG
  const link = document.createElement('a');
  link.download = `holy-bible-kjv-widget-${opts.reference.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
