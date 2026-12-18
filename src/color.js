/**
 * Colour for covers: @logomarks/image-effects' colour helpers, with a `toHex` that keeps a colour's opacity (1.11.0).
 * `#ff6a4d66`, `rgba(255 106 77 / 0.4)` and the like come out as `#rrggbbaa`, which SVG paints as is; an opaque colour
 * comes out as `#rrggbb`, as before. The maths (mixing, contrast, OKLCH) reads the first six digits and ignores the
 * opacity, so a see-through colour mixes and measures as its opaque self.
 *
 * @module color
 */
import { toHex as opaqueHex } from '@logomarks/image-effects/color';

export * from '@logomarks/image-effects/color';

/**
 * A colour's opacity, 0–1: from `#rrggbbaa`, `#rgba`, `rgba()`/`hsla()`, or `rgb(… / a)`; 1 for anything else.
 *
 * @param {unknown} v
 * @returns {number}
 */
export function alphaOf(v) {
  if (typeof v !== 'string') return 1;
  const t = v.trim();
  let m = /^#(?:[0-9a-f]{3}([0-9a-f])|[0-9a-f]{6}([0-9a-f]{2}))$/i.exec(t);
  if (m) return parseInt(m[1] ? m[1] + m[1] : m[2], 16) / 255;
  m = /^(?:rgb|hsl)a?\((.*)\)$/i.exec(t);
  if (!m) return 1;
  const body = m[1];
  const a = body.includes('/') ? body.split('/')[1] : body.split(',').length === 4 ? body.split(',')[3] : undefined;
  if (a === undefined) return 1;
  const s = a.trim();
  const n = s.endsWith('%') ? parseFloat(s) / 100 : parseFloat(s);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 1;
}

/**
 * Any CSS colour as hex: `#rrggbb`, or `#rrggbbaa` when it is see-through.
 *
 * @param {string} v - Hex, `rgb()`, `hsl()` or a name.
 * @returns {string}
 */
export function toHex(v) {
  const hex = opaqueHex(v);
  const a = alphaOf(v);
  return a < 1 ? `${hex.slice(0, 7)}${Math.round(a * 255).toString(16).padStart(2, '0')}` : hex;
}
