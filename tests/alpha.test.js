// See-through palette colours (1.11.0): a role given with opacity paints as #rrggbbaa; everything derived from it
// (mixes, contrast, the mode) works on the opaque colour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defineRecipe, renderSvg, resolvePalette } from '../src/index.js';
import { alphaOf, toHex } from '../src/color.js';

test('alphaOf reads hex, rgba() and the slash syntax', () => {
  assert.equal(alphaOf('#ff000080'), 128 / 255);
  assert.equal(alphaOf('#f008'), 136 / 255);
  assert.equal(alphaOf('rgba(255, 0, 0, 0.5)'), 0.5);
  assert.equal(alphaOf('rgb(255 0 0 / 40%)'), 0.4);
  assert.equal(alphaOf('#ff0000'), 1);
  assert.equal(alphaOf('red'), 1);
});

test('toHex keeps opacity, and leaves opaque colours as six digits', () => {
  assert.equal(toHex('#ff6a4d'), '#ff6a4d');
  assert.equal(toHex('rgba(255, 106, 77, 0.4)'), '#ff6a4d66');
  assert.equal(toHex('#FF6A4D66').toLowerCase(), '#ff6a4d66');
});

test('a palette keeps each role\'s opacity; what is derived is opaque', () => {
  const p = resolvePalette({ bg: '#15303a', text: '#ffffffcc', accent: '#ff6a4d66' });
  assert.equal(p.text, '#ffffffcc');
  assert.equal(p.accent, '#ff6a4d66');
  assert.equal(p.bg, '#15303a');
  assert.equal(p.mode, 'dark');
  assert.match(p.muted, /^#[0-9a-f]{6}$/);
  assert.equal(resolvePalette({ bg: '#15303a', text: '#ffffff', accent: '#ff6a4d' }).accent, '#ff6a4d');
});

test('a cover paints see-through roles as they were given', async () => {
  const json = JSON.parse(await readFile(new URL('../recipes/release/centrepiece.json', import.meta.url), 'utf8'));
  const svg = await renderSvg({ recipe: defineRecipe(json), seed: 's', width: 300, height: 300, mark: '<path d="M64 64h384v384H64z"/>', palette: { bg: '#15303a00', text: '#ffffffcc', accent: '#ff6a4d66' }, artist: 'A', title: 'T', fill: 'solid' });
  assert.match(svg, /#15303a00/);
  assert.match(svg, /#ff6a4d66/);
  assert.match(svg, /#ffffffcc/);
});
