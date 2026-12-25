import { LEVELS, type CardFace } from '@/components/card/ShowCard';
import { drawRings } from '@/stage/rings2d';

const W = 1080, PAD = 84;
const BLUE = '#1b2cb8', PAPER = '#eef3df', INK = '#16208f';

/** Draws the card straight to a picture, so it is sharp and looks the same everywhere. */
export async function cardImage(face: CardFace): Promise<Blob> {
  await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const display = `${css.getPropertyValue('--font-display')}, sans-serif`;
  const text = `${css.getPropertyValue('--font-text')}, sans-serif`;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const font = (weight: number, size: number, family = text, stretch: CanvasFontStretch = 'normal') => {
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fontStretch = stretch;
  };
  const wrap = (line: string, width: number) => {
    const rows: string[] = [];
    let row = '';
    for (const word of line.split(/\s+/)) {
      const next = row ? `${row} ${word}` : word;
      if (row && ctx.measureText(next).width > width) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    return row ? [...rows, row] : rows;
  };

  // Measure first: the picture is as tall as its words need.
  let size = 210;
  const fit = () => {
    font(700, size, display, 'semi-condensed');
    ctx.letterSpacing = `${-size * 0.03}px`;
    return Math.max(...face.emotion.split(/\s+/).map((w) => ctx.measureText(w).width));
  };
  while (size > 70 && fit() > W - PAD * 2) size -= 4;
  const title = wrap(face.emotion, W - PAD * 2);
  ctx.letterSpacing = '0px';
  const front = 700 + title.length * size * 0.95 + 150;
  font(400, 46);
  const helps = face.helps.map((line) => wrap(line, W - PAD * 2 - 66));
  font(400, 42);
  const note = face.note ? wrap(face.note, W - PAD * 2) : [];
  const height = Math.round(
    front + 96 + 70 + helps.reduce((sum, rows) => sum + rows.length * 60 + 22, 0) + (note.length ? 70 + note.length * 56 : 0) + 130,
  );

  canvas.width = W;
  canvas.height = height;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, front);
  ctx.clip();
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, W, front);
  drawRings(ctx, face.layers, { x: W * 0.72, y: 262, reach: 440, time: 1.35 });
  ctx.restore();

  ctx.fillStyle = PAPER;
  let y = 700;
  font(560, 56);
  ctx.fillText('I’m feeling', PAD, y);
  font(700, size, display, 'semi-condensed');
  ctx.letterSpacing = `${-size * 0.03}px`;
  for (const row of title) ctx.fillText(row, PAD - size * 0.04, (y += size * 0.92));
  ctx.letterSpacing = '0px';
  font(560, 52);
  ctx.fillText(LEVELS[face.level] ?? face.level, PAD, y + 88);

  ctx.fillStyle = INK;
  y = front + 116;
  font(700, 52);
  ctx.fillText('What helps me right now', PAD, y);
  y += 24;
  for (const rows of helps) {
    ctx.strokeStyle = BLUE;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(PAD + 18, y + 42, 13, 0, Math.PI * 2);
    ctx.stroke();
    font(400, 46);
    for (const row of rows) ctx.fillText(row, PAD + 66, (y += 60));
    y += 22;
  }
  if (note.length) {
    y += 34;
    ctx.fillStyle = '#c0cbab';
    ctx.fillRect(PAD, y, W - PAD * 2, 4);
    ctx.fillStyle = INK;
    y += 24;
    font(400, 42);
    for (const row of note) ctx.fillText(row, PAD, (y += 56));
  }
  font(560, 34);
  ctx.fillStyle = BLUE;
  ctx.fillText('EmoLens', PAD, height - 56);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the picture'))), 'image/png'),
  );
}

export const cardText = ({ emotion, level, helps, note }: CardFace) =>
  [`I’m feeling: ${emotion} (${(LEVELS[level] ?? level).toLowerCase()})`, '', 'What helps me right now:', ...helps.map((h) => `- ${h}`), ...(note ? ['', note] : [])].join('\n');
