// The centrepiece release cover (1.9.0): the figure, its three fills, the type's three places, the optional label
// block, and the tall canvas (a Spotify Canvas) with no type.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderSvg, defineRecipe, describeParams } from '../src/index.js';

const json = JSON.parse(await readFile(new URL('../recipes/release/centrepiece.json', import.meta.url), 'utf8'));
const recipe = defineRecipe(json);
const mark = '<path d="M64 64h384v384H64z"/>';
const base = { recipe, seed: 's', format: 'release', width: 600, height: 600, mark, palette: { bg: '#15303a', text: '#ffffff', accent: '#ff6a4d' } };

test('centrepiece: the figure in the accent, the artist and title over it, no label block by default', async () => {
  const svg = await renderSvg({ ...base, artist: 'Artist', title: 'Title' });
  assert.match(svg, /#ff6a4d/i);
  const plain = await renderSvg({ ...base, artist: '', title: '' });
  assert.ok(svg.length > plain.length, 'the type adds outlines');
  const labelled = await renderSvg({ ...base, artist: 'Artist', title: 'Title', label: 'Label', catalog: 'LB001', logo: mark });
  assert.ok(labelled.length > svg.length, 'the label block draws when it is given');
});

test('centrepiece: outline and gradient figures', async () => {
  const outline = await renderSvg({ ...base, fill: 'outline', stroke: 12 });
  assert.match(outline, /stroke-width=['"]12['"]/);
  assert.match(outline, /fill=['"]none['"]/);
  const gradient = await renderSvg({ ...base, fill: 'gradient', fade: 0.9 });
  assert.match(gradient, /<linearGradient/);
  assert.doesNotMatch(await renderSvg(base), /<linearGradient/);
});

test('centrepiece: the type moves with `type`', async () => {
  const at = await Promise.all(['top-left', 'bottom-left', 'under'].map((type) => renderSvg({ ...base, artist: 'Artist', title: 'Title', type })));
  assert.equal(new Set(at).size, 3);
});

test('centrepiece: a tall canvas draws the figure and no type (a Spotify Canvas)', async () => {
  const canvas = { ...base, format: 'spotify-canvas', width: 540, height: 960, artist: 'Artist', title: 'Title', label: 'Label' };
  const withType = await renderSvg(canvas);
  const without = await renderSvg({ ...canvas, artist: '', title: '', label: '' });
  // the document's <title> names the release; the picture itself has no words
  const art = (svg) => svg.replace(/ role="img"/, '').replace(/<title>[^<]*<\/title>/, '');
  assert.equal(art(withType), art(without), 'no words on a Canvas');
  assert.match(withType, /#ff6a4d/i);
});

test('centrepiece: describeParams gives an editor every control', () => {
  const specs = Object.fromEntries(describeParams(json).map((s) => [s.name, s]));
  assert.deepEqual(specs.fill.enum, ['solid', 'outline', 'gradient']);
  assert.deepEqual(specs.type.enum, ['top-left', 'bottom-left', 'under']);
  assert.deepEqual(specs.field.enum, ['flat', 'glow', 'grain']);
  assert.equal(specs.mark.type, 'mark');
  assert.equal(specs.logo.type, 'mark');
  assert.equal(specs.logo.optional, true);
  assert.equal(specs.scale.min, 0.25);
});
