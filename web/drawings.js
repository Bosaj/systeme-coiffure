// Simple drawings made for this project: face shapes and the four haircuts, front view.
// Built as SVG elements (no images to license, nothing loaded from elsewhere).
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...kids);
  return n;
}

// Outline of each face shape in a 60 x 80 box.
export const SHAPE_PATHS = {
  oval: 'M30 6 C47 6 52 24 52 40 C52 58 42 74 30 74 C18 74 8 58 8 40 C8 24 13 6 30 6 Z',
  round: 'M30 10 C46 10 54 24 54 40 C54 58 44 70 30 70 C16 70 6 58 6 40 C6 24 14 10 30 10 Z',
  square: 'M14 8 H46 C51 8 53 11 53 16 V58 C53 66 48 72 40 72 H20 C12 72 7 66 7 58 V16 C7 11 9 8 14 8 Z',
  oblong: 'M30 3 C44 3 47 18 47 40 C47 62 41 77 30 77 C19 77 13 62 13 40 C13 18 16 3 30 3 Z',
  heart: 'M10 14 C14 6 24 6 30 9 C36 6 46 6 50 14 C54 24 51 40 44 54 C40 63 35 72 30 75 C25 72 20 63 16 54 C9 40 6 24 10 14 Z',
  diamond: 'M30 4 C36 4 40 12 45 22 C50 32 54 38 52 44 C48 56 38 72 30 76 C22 72 12 56 8 44 C6 38 10 32 15 22 C20 12 24 4 30 4 Z',
};

export function faceShapeIcon(shape, title = '') {
  return svg('svg', { viewBox: '0 0 60 80', class: 'shape-icon', role: 'img', 'aria-label': title },
    svg('path', { d: SHAPE_PATHS[shape] || SHAPE_PATHS.oval, class: 'shape-outline' }));
}

// Where each fade starts on the side of the head (fraction of the head's height).
const FADE_TOP = { 'low-taper': 0.78, low: 0.68, mid: 0.52, high: 0.36 };

// Hair on top for each catalog style.
const TOPS = {
  'mid-drop-fade-crop': (g) => [
    // short textured top with a choppy fringe
    svg('path', { d: 'M40 48 C40 24 56 14 80 14 C104 14 120 24 120 48 L115 54 L110 46 L104 57 L98 47 L92 59 L86 47 L80 58 L74 47 L68 59 L62 47 L56 57 L50 46 L45 54 Z', fill: g }),
  ],
  'low-taper-curls': (g) => [
    ...[[52, 34], [66, 26], [80, 22], [94, 26], [108, 34], [46, 48], [60, 40], [74, 36], [88, 36], [102, 40], [114, 48], [58, 54], [80, 48], [102, 54]]
      .map(([cx, cy]) => svg('circle', { cx, cy, r: 11, fill: g, class: 'curl' })),
  ],
  'classic-side-part-taper': (g) => [
    svg('path', { d: 'M38 54 C36 28 54 14 82 14 C106 14 122 26 122 48 L120 56 C112 42 96 34 64 36 C54 38 46 44 40 56 Z', fill: g }),
    svg('path', { d: 'M62 18 C60 26 60 32 64 36', class: 'part-line' }),
  ],
  'high-skin-fade-buzz': (g) => [
    svg('path', { d: 'M44 46 C44 28 58 20 80 20 C102 20 116 28 116 46 C108 40 96 38 80 38 C64 38 52 40 44 46 Z', fill: g, opacity: 0.85 }),
  ],
};

export function haircutDrawing(style, title = '') {
  const id = `fade${uid++}`;
  const start = FADE_TOP[style.fadeHeight] ?? 0.6;
  // Side hair: solid near the top, fading to skin from the fade line down.
  const grad = svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: 0, class: 'hair-stop' }),
    svg('stop', { offset: Math.max(0, start - 0.18), class: 'hair-stop' }),
    svg('stop', { offset: start, class: 'hair-stop', 'stop-opacity': 0.35 }),
    svg('stop', { offset: Math.min(1, start + 0.12), class: 'hair-stop', 'stop-opacity': 0 }));
  const head = [
    svg('ellipse', { cx: 40, cy: 78, rx: 7, ry: 12, class: 'skin' }),
    svg('ellipse', { cx: 120, cy: 78, rx: 7, ry: 12, class: 'skin' }),
    svg('path', { d: 'M80 22 C108 22 120 44 120 76 C120 112 102 136 80 136 C58 136 40 112 40 76 C40 44 52 22 80 22 Z', class: 'skin' }),
    // sides of the head with the fade
    svg('path', { d: 'M40 40 C38 54 38 72 42 96 L50 96 C46 74 46 56 50 42 Z', fill: `url(#${id})` }),
    svg('path', { d: 'M120 40 C122 54 122 72 118 96 L110 96 C114 74 114 56 110 42 Z', fill: `url(#${id})` }),
  ];
  const face = [
    svg('path', { d: 'M62 82 Q68 78 74 82', class: 'feature' }),
    svg('path', { d: 'M86 82 Q92 78 98 82', class: 'feature' }),
    svg('path', { d: 'M80 88 L77 104 L83 104', class: 'feature' }),
    svg('path', { d: 'M70 116 Q80 122 90 116', class: 'feature' }),
  ];
  const neck = svg('path', { d: 'M66 132 L66 154 L94 154 L94 132', class: 'skin' });
  const top = (TOPS[style.id] || TOPS['mid-drop-fade-crop'])(`url(#${id}-top)`);
  const topGrad = svg('linearGradient', { id: `${id}-top`, x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: 0, class: 'hair-stop' }), svg('stop', { offset: 1, class: 'hair-stop' }));
  return svg('svg', { viewBox: '0 0 160 160', class: 'cut-drawing', role: 'img', 'aria-label': title },
    svg('defs', {}, grad, topGrad), neck, ...head, ...top, ...face);
}

// Lines drawn over the scanned photo: forehead, cheekbones, jaw and length.
export function overlayLines(landmarks, width, height) {
  const p = (i) => [landmarks[i].x * width, landmarks[i].y * height];
  return [
    { key: 'forehead', a: p(54), b: p(284) },
    { key: 'cheek', a: p(234), b: p(454) },
    { key: 'jaw', a: p(58), b: p(288) },
    { key: 'length', a: p(10), b: p(152) },
  ];
}
