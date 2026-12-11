// Background layers. Stack them in order: base -> image/texture -> shapes -> content -> grain.
import { W, H, grainUri } from '../core/util.mjs';

const css = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null).map(([key, v]) => `${key}:${v}`).join(';');

export const color = (c, { blend, opacity } = {}) =>
  `<div class="fill" style="${css({ background: c, 'mix-blend-mode': blend, opacity })}"></div>`;

export const image = (src, { position = 'center', transform, blend, opacity, fit = 'cover' } = {}) =>
  `<img class="bg" src="${src}" style="${css({ 'object-position': position, 'object-fit': fit, transform, 'mix-blend-mode': blend, opacity })}">`;

// Base color with a texture image laid on top in luminosity, so the texture never shifts the palette.
export const paper = (base, src, { opacity = 0.55 } = {}) => color(base) + image(src, { blend: 'luminosity', opacity });

export const grain = ({ opacity = 0.3, freq = 0.85, blend = 'multiply' } = {}) =>
  `<div class="fill" style="background-image:${grainUri({ opacity, freq })};mix-blend-mode:${blend};pointer-events:none"></div>`;

export const columns = ({ step = 90, offset = 60, color: c = 'rgba(0,0,0,.07)' } = {}) =>
  `<div class="fill" style="background-image:linear-gradient(90deg,${c} 1px,transparent 1px);background-size:${step}px 100%;background-position:${offset}px 0"></div>`;

// An image shown only inside a circle (Swiss spray's signature move).
export const imageCircle = (src, { x, y, d, position = 'center' }) =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${d}px;height:${d}px;border-radius:50%;background:url(${src}) ${position}/cover"></div>`;

// An image shown only inside arbitrary SVG shapes (rects, paths, text).
export const imageClip = (src, shapes, id = 'clip' + Math.random().toString(36).slice(2, 7)) =>
  `<svg class="fill" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="${id}">${shapes}</clipPath></defs>
   <image href="${src}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/></svg>`;

export const block = (x, y, w, h, bg, extra = '') =>
  `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${bg};${extra}"></div>`;

export const halftone = (c, size = 16, dot = 4.5) => `radial-gradient(${c} ${dot}px, transparent ${dot + 0.6}px) 0 0/${size}px ${size}px`;
