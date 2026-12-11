// Text elements. All take pre-escaped or trusted HTML; escape user text with esc() first.

const px = (v) => (typeof v === 'number' ? v + 'px' : v);

// Absolutely positioned text box. Pass x/y or right/bottom.
export function box(html, o = {}) {
  const s = {
    position: 'absolute', left: px(o.x), top: px(o.y), right: px(o.right), bottom: px(o.bottom), width: px(o.w),
    'font-family': o.family, 'font-size': px(o.size), 'font-weight': o.weight, 'font-style': o.italic ? 'italic' : undefined,
    color: o.color, 'line-height': o.lh, 'letter-spacing': o.ls, 'text-align': o.align, 'text-transform': o.upper ? 'uppercase' : undefined,
    'white-space': o.nowrap ? 'nowrap' : undefined, transform: o.rotate ? `rotate(${o.rotate}deg)` : undefined, opacity: o.opacity,
  };
  const style = Object.entries(s).filter(([, v]) => v !== undefined).map(([a, b]) => `${a}:${b}`).join(';');
  return `<div${o.cls ? ` class="${o.cls}"` : ''} style="${style};${o.style ?? ''}">${html}</div>`;
}

// The same word repeated and fading, filled with a gradient (spray posters).
export const stacked = (word, { n = 4, size = 200, gradient, family, lh = 0.84 }) =>
  Array.from({ length: n }, (_, i) =>
    `<div style="font-family:${family};font-size:${size}px;line-height:${lh};text-transform:uppercase;white-space:nowrap;color:transparent;background:${gradient};-webkit-background-clip:text;background-clip:text;opacity:${(1 - i * (0.8 / n)).toFixed(2)}">${word}</div>`
  ).join('');

// Two-ink misregistered print: under-layer offset, top layer multiplied.
export const offsetPrint = (text, { x, y, size, under, over, dx = 8, dy = 7, family }) =>
  box(text, { x: x + dx, y: y + dy, size, color: under, family, lh: 0.86, ls: '-.03em', nowrap: true }) +
  box(text, { x, y, size, color: over, family, lh: 0.86, ls: '-.03em', nowrap: true, style: 'mix-blend-mode:multiply' });
