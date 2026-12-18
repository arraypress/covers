// The 1.10.0 release covers: volume (the number as the artwork), ring (the type round the mark), wallpaper (the mark
// as a brick repeat with a band of type) and kaleidoscope (the mark mirrored round a centre); centrepiece's banner on
// a wide canvas (headers and channel art); and the music formats beside them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defineRecipe, describeParams, renderSvg, FORMATS } from '../src/index.js';

const load = async (name) => JSON.parse(await readFile(new URL(`../recipes/release/${name}.json`, import.meta.url), 'utf8'));
const mark = '<path d="M64 64h200v384H64z"/>';
const palette = { bg: '#15303a', text: '#ffffff', accent: '#ff6a4d' };
const base = (json, o = {}) => ({ recipe: defineRecipe(json), seed: 's', width: 400, height: 400, mark, palette, artist: 'Artist', title: 'Title', ...o });
const count = (svg, re) => (svg.match(re) ?? []).length;

for (const name of ['volume', 'ring', 'wallpaper', 'kaleidoscope']) {
  test(`${name}: draws the mark in the accent, and the artist's name changes it`, async () => {
    const json = await load(name);
    const a = await renderSvg(base(json));
    assert.match(a, /#ff6a4d/i);
    const b = await renderSvg(base(json, { artist: 'Someone Else' }));
    assert.notEqual(a, b);
    assert.ok(describeParams(json).length >= 4, 'gives an editor its controls');
  });
}

test('volume: the number is the artwork, solid or as an outline', async () => {
  const json = await load('volume');
  const one = await renderSvg(base(json, { number: '01' }));
  const two = await renderSvg(base(json, { number: '02' }));
  assert.notEqual(one, two);
  const outline = await renderSvg(base(json, { numeral: 'outline' }));
  assert.match(outline, /fill=['"]none['"]/);
});

test('wallpaper: more tiles across draws more marks; the band can go', async () => {
  const json = await load('wallpaper');
  const few = await renderSvg(base(json, { cols: 3 }));
  const many = await renderSvg(base(json, { cols: 8 }));
  assert.ok(count(many, /M64 64/g) > count(few, /M64 64/g));
  assert.notEqual(await renderSvg(base(json, { band: 'none' })), few);
});

test('kaleidoscope: one copy of the mark per `count`', async () => {
  const json = await load('kaleidoscope');
  const six = await renderSvg(base(json, { count: '6' }));
  const twelve = await renderSvg(base(json, { count: '12' }));
  assert.ok(count(twelve, /<use\b/g) > count(six, /<use\b/g) || count(twelve, /M64 64/g) > count(six, /M64 64/g));
});

test('ring: once, twice or three times round', async () => {
  const json = await load('ring');
  const at = await Promise.all(['1', '2', '3'].map((repeat) => renderSvg(base(json, { repeat }))));
  assert.equal(new Set(at).size, 3);
});

test('centrepiece: a wide canvas draws a banner, the figure alone where bannerX puts it', async () => {
  const json = await load('centrepiece');
  const wide = (o) => renderSvg(base(json, { width: 1330, height: 570, label: 'Label', ...o }));
  const banner = await wide({});
  const nameless = await wide({ artist: '', title: '', label: '' });
  const bare = (svg) => svg.replace(/ role="img"><title>[^<]*<\/title>/, '>');
  assert.equal(bare(banner), bare(nameless), 'no type on a banner (only the SVG\'s title names it)');
  assert.notEqual(await wide({ bannerX: 0.7 }), banner);
  assert.notEqual(await wide({ bannerScale: 30 }), banner);
  // the square cover is as it was
  assert.notEqual(await renderSvg(base(json)), await renderSvg(base(json, { artist: '' })));
});

test('formats: the Spotify header and Apple Music motion artwork', () => {
  assert.deepEqual([FORMATS['spotify-header'].width, FORMATS['spotify-header'].height], [2660, 1140]);
  assert.deepEqual([FORMATS['apple-music-motion'].width, FORMATS['apple-music-motion'].height], [3840, 3840]);
  assert.deepEqual([FORMATS['apple-music-motion-tall'].width, FORMATS['apple-music-motion-tall'].height], [2048, 2732]);
});

test("fit: 'wrap' never breaks a word: a long one shrinks the size instead", async () => {
  const draw = (fit) => renderSvg({ width: 600, height: 600, seed: 'w', layers: [{ id: 't', type: 'text', content: 'Extraordinarily', size: 300, maxWidth: 400, fit, anchor: 'top-left', margin: 0 }] });
  // one word on one line filling the width, as `fit: 'width'` sets it (it used to break across three lines)
  assert.equal(await draw('wrap'), await draw('width'));
});

test('a layer in a group takes an option named after it: centrepiece\'s figure moves alone', async () => {
  const json = await load('centrepiece');
  const still = await renderSvg(base(json));
  const moving = await renderSvg(base(json, { figure: { motion: { rotate: 360, duration: 8, easing: 'linear' } } }));
  assert.notEqual(moving, still);
  assert.match(moving, /@keyframes/);
  assert.equal(await renderSvg(base(json, { figure: false })).then((s) => s.includes('M64 64')), false, 'false removes it');
});
