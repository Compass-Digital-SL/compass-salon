import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');
const scene = readFileSync(join(root, 'src/scene.js'), 'utf8');

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length}`);
  const desc = html.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length}`);
  assert.match(desc, /concept/i);
});

test('canonical matches og:url', () => {
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1];
  const og = html.match(/<meta property="og:url" content="([^"]+)"/)[1];
  assert.equal(canonical, og);
});

test('every img has alt, width and height', () => {
  for (const tag of html.match(/<img\b[^>]*>/g)) {
    assert.match(tag, /\salt="/, tag);
    assert.match(tag, /\swidth="\d+"/, tag);
    assert.match(tag, /\sheight="\d+"/, tag);
  }
});

test('local asset paths exist', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((p) => !p.startsWith('//'));
  for (const p of refs) assert.ok(existsSync(join(root, p)), `missing ${p}`);
  assert.ok(existsSync(join(root, 'assets/js/scene.js')), 'scene bundle missing');
});

test('no placeholders or invented contacts', () => {
  for (const src of [html, js]) {
    assert.doesNotMatch(src, /TODO|lorem|\[X\]/i);
  }
  const phones = [...(html + js).matchAll(/\+94[\s\d]{9,13}/g)].map((m) => m[0].replace(/\s/g, ''));
  for (const p of phones) assert.equal(p, '+94763651998');
  const emails = [...(html + js).matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)].map((m) => m[0]);
  for (const e of emails) assert.equal(e, 'info@compassdigital.space');
  assert.doesNotMatch(html, /tel:|wa\.me|mailto:/, 'contacts must come from CONFIG in script.js');
});

test('JSON-LD parses and says it is a concept', () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(raw);
  const org = data['@graph'].find((n) => n['@type'] === 'Organization');
  assert.match(org.description, /fictional/);
  assert.equal(org.address, undefined);
});

test('sample data is labelled', () => {
  assert.ok((html.match(/data-sample/g) || []).length >= 4);
});

test('3D starts only after every constant it uses is declared', () => {
  const lines = js.split('\n');
  const lastConst = lines.reduce((acc, l, i) => (/^const /.test(l) ? i : acc), -1);
  const startLine = lines.findIndex((l) => /^start\(\);\s*$/.test(l));
  assert.ok(startLine > lastConst, 'start() must come after the last top-level const');
  assert.equal(lines.filter((l) => /^start\(\);/.test(l)).length, 1);
  assert.match(scene, /export function createScene/);
});
