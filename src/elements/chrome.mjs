// Page furniture: corner labels, folios, credit line.
import { esc } from '../core/util.mjs';

export const corner = (lines, { pos = 'tl', color, size = 22, family, weight = 500, upper = false, ls } = {}) => {
  const [v, h] = [pos[0] === 't' ? 'top:56px' : 'bottom:50px', pos[1] === 'l' ? 'left:60px' : 'right:60px;text-align:right'];
  return `<div style="position:absolute;${v};${h};font-size:${size}px;line-height:1.25;font-weight:${weight};${color ? `color:${color};` : ''}${family ? `font-family:${family};` : ''}${upper ? 'text-transform:uppercase;' : ''}${ls ? `letter-spacing:${ls};` : ''}">${lines.join('<br>')}</div>`;
};

// "02 / 05"
export const counter = (sc) => `${String(sc.n).padStart(2, '0')} / ${String(sc.count).padStart(2, '0')}`;

export const credit = 'Made with linkedinwrapped, open source';

export { esc };
