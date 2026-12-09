import test from 'node:test';
import assert from 'node:assert/strict';

import type { NavState } from '../src/types.ts';
import { Nav } from '../src/nav.ts';
import { Highlight } from '../src/highlight.ts';
import { course } from '../src/content/bw-02/course.ts';

const chapters = course.chapters.map((chapter) => {
  const slides = chapter.sections.flatMap((s) => s.slides);
  return { chapter, slides, steps: slides.map((s) => s.steps.length) };
});
const hashChapters = chapters.map((c) => ({ id: c.chapter.id, steps: c.steps }));

const SECTIONS = ['understanding-dotnet', 'dotnet-vs-framework', 'execution-pipeline', 'nuget-and-cli', 'other-platforms'];
const SLIDES = [
  'what-is-dotnet', 'what-can-we-build', 'two-generations', 'framework-vs-modern', 'which-dotnet', 'cpu-and-csharp', 'journey-of-a-csharp-app', 'what-is-il',
  'what-clr-does', 'when-app-runs', 'what-is-nuget', 'project-file', 'dotnet-cli', 'three-pipelines', 'one-backend', 'recap',
];

const walk = (steps: number[], start: NavState, move: (s: NavState, steps: number[]) => NavState, n: number) => { let s = start; for (let i = 0; i < n; i++) s = move(s, steps); return s; };
const key = (id: string) => (s: NavState) => Nav.toHash(id, s);
const refsOf = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1]);
const pairs = (v: string) => v.split(',');

chapters.forEach(({ chapter, slides, steps }) => {
  const total = steps.reduce((a, b) => a + b, 0) + slides.length - 1;
  const id = chapter.id;

  test(`nav ${id}: next visits every (slide, step) once, in order`, () => {
    let s = Nav.first();
    const seen = [s];
    for (let i = 0; i < total; i++) { s = Nav.next(s, steps); seen.push(s); }
    assert.equal(new Set(seen.map(key(id))).size, total + 1);
    assert.deepEqual(s, Nav.last(steps));
  });

  test(`nav ${id}: prev reverses next exactly, from every state, for every distance`, () => {
    const order = [Nav.first()];
    while (Nav.toHash(id, order[order.length - 1]) !== Nav.toHash(id, Nav.last(steps))) order.push(Nav.next(order[order.length - 1], steps));
    order.forEach((start, i) => {
      for (let k = 1; i + k < order.length; k++) {
        const fwd = walk(steps, start, Nav.next, k);
        assert.deepEqual(fwd, order[i + k]);
        assert.deepEqual(walk(steps, fwd, Nav.prev, k), start);
      }
    });
  });

  test(`nav ${id}: prev at step 0 lands on the previous slide fully revealed`, { skip: steps.length < 2 }, () => {
    const b = steps.length - 1, a = b - 1;
    assert.deepEqual(Nav.prev({ slide: b, step: 0 }, steps), { slide: a, step: steps[a] });
    assert.deepEqual(Nav.next({ slide: a, step: steps[a] }, steps), { slide: b, step: 0 });
  });

  test(`nav ${id}: Home, End and bounds`, () => {
    const end = { slide: steps.length - 1, step: steps[steps.length - 1] };
    assert.deepEqual(Nav.first(), { slide: 0, step: 0 });
    assert.deepEqual(Nav.last(steps), end);
    assert.deepEqual(Nav.prev(Nav.first(), steps), Nav.first());
    assert.deepEqual(Nav.next(end, steps), end);
    assert.deepEqual(Nav.go(steps, -5, 3), { slide: 0, step: Math.min(3, steps[0]) });
    assert.deepEqual(Nav.go(steps, 99, 99), end);
  });

  test(`content ${id}: section and slide minutes add up`, () => {
    chapter.sections.forEach((sec) => assert.equal(sec.slides.reduce((a, s) => a + s.minutes, 0), sec.minutes, sec.id));
    assert.equal(chapter.sections.reduce((a, s) => a + s.minutes, 0), chapter.minutes);
  });

  test(`content ${id}: every slide has notes, steps and minutes`, () => {
    slides.forEach((s) => {
      assert.ok(s.title && s.subtitle, `${s.id} title/subtitle`);
      assert.ok(s.steps.length >= 1 && s.steps.every((d) => typeof d === 'string' && d), `${s.id} steps`);
      assert.ok(s.minutes > 0, `${s.id} minutes`);
      const n = s.notes as unknown as Record<string, string>;
      ['explain', 'example', 'clarify', 'time', 'transition'].forEach((k) => assert.ok(n[k], `${s.id} notes.${k}`));
      assert.ok(s.notes.points.length >= 1, `${s.id} notes.points`);
      assert.equal(typeof s.render, 'function');
    });
  });

  test(`content ${id}: render() output only references steps the slide declares`, () => {
    slides.forEach((s) => {
      const html = s.render();
      assert.ok(html.includes('class="canvas"'), `${s.id} has a diagram`);
      const refs = refsOf(html, /data-(?:step|until|cur|dim|packet-step)="([\d,-]+)"/g).flatMap((r) => (r.match(/\d+/g) || []).map(Number));
      assert.ok(refs.length > 0, `${s.id} reveals something`);
      assert.ok(Math.max(...refs) <= s.steps.length, `${s.id} references step ${Math.max(...refs)} of ${s.steps.length}`);
      const used = new Set(refs);
      for (let n = 1; n <= s.steps.length; n++) assert.ok(used.has(n) || s.onStep, `${s.id} step ${n} changes nothing`);
    });
  });

  test(`content ${id}: every packet has an edge, every shown view has a button`, () => {
    slides.forEach((s) => {
      const html = s.render();
      const edges = new Set(refsOf(html, /data-edge="([^"]+)"/g));
      refsOf(html, /data-packet="([^"]+)"/g).forEach((p) => assert.ok(edges.has(p), `${s.id} packet ${p} has no edge`));
      const sets = new Set(refsOf(html, /data-set="([^"]+)"/g).flatMap(pairs));
      refsOf(html, /data-(?:show|lit)="([^"]+)"/g).flatMap(pairs).forEach((v) => assert.ok(sets.has(v) || s.onStep, `${s.id} view ${v} has no data-set`));
    });
  });

  test(`content ${id}: outcomes point at real sections`, () => {
    assert.ok(chapter.outcomes.length > 0);
    chapter.outcomes.forEach(([t, n]) => assert.ok(Number.isInteger(n) && n >= 1 && n <= chapter.sections.length, t));
  });
});

test('content: chapter, section and slide ids are unique across the course', () => {
  const unique = (ids: string[]) => assert.equal(new Set(ids).size, ids.length, ids.join());
  unique(course.chapters.map((c) => c.id));
  unique(course.chapters.flatMap((c) => c.sections.map((s) => s.id)));
  unique(chapters.flatMap((c) => c.slides.map((s) => s.id)));
  course.chapters.forEach((c) => assert.match(c.id, /^[A-Za-z]/, `${c.id} must start with a letter`));
});

test('content: chapter 1 baseline', () => {
  const c = chapters.find((x) => x.chapter.id === 'chapter-01')!;
  assert.equal(c.chapter.minutes, 30);
  assert.deepEqual(c.chapter.sections.map((s) => s.id), SECTIONS);
  assert.deepEqual(c.slides.map((s) => s.id), SLIDES);
});

test('nav: hash parsing, clamping and round-trip', () => {
  const st = chapters[0].steps;
  const s = { slide: 6, step: 3 };
  const at = (h: string) => Nav.parseHash(h, hashChapters);
  assert.equal(Nav.toHash('chapter-01', s), '#/chapter-01/7/3');
  assert.deepEqual(at('#/chapter-01/7/3'), { chapter: 0, ...s });
  assert.deepEqual(at(Nav.toHash('chapter-01', s)), { chapter: 0, ...s });
  assert.deepEqual(at('#/chapter-01/7/99'), { chapter: 0, slide: 6, step: st[6] });
  assert.deepEqual(at('#/chapter-01/7'), { chapter: 0, slide: 6, step: 0 });
  assert.deepEqual(at('#/chapter-01/99/1'), { chapter: 0, ...Nav.go(st, 99, 1) });
  assert.deepEqual(at('#/chapter-01'), { chapter: 0, ...Nav.first() });
  assert.deepEqual(at('#/7/3'), { chapter: 0, ...s });
  assert.deepEqual(at('#/7'), { chapter: 0, slide: 6, step: 0 });
  assert.deepEqual(at('#/nope/2/1'), { chapter: 0, ...Nav.first() });
  assert.deepEqual(at('#/7/3/1'), { chapter: 0, ...Nav.first() });
  assert.deepEqual(at('#nonsense'), { chapter: 0, ...Nav.first() });
  assert.deepEqual(at(''), { chapter: 0, ...Nav.first() });
});

test('nav: hash picks the right chapter with several registered', () => {
  const two = [{ id: 'chapter-01', steps: chapters[0].steps }, { id: 'x', steps: [2, 3] }];
  assert.deepEqual(Nav.parseHash('#/x/2/9', two), { chapter: 1, slide: 1, step: 3 });
  assert.deepEqual(Nav.parseHash('#/x', two), { chapter: 1, ...Nav.first() });
  assert.deepEqual(Nav.parseHash('#/2/1', two), { chapter: 0, slide: 1, step: 1 });
  assert.deepEqual(Nav.parseHash(Nav.toHash('x', { slide: 1, step: 2 }), two), { chapter: 1, slide: 1, step: 2 });
});

test('highlight: marks, escaping and tokens', () => {
  const out = Highlight.html('a < b [[mark x cur=3]]var[[/mark]]', 'csharp');
  assert.match(out, /&lt;/);
  assert.match(out, /<span class="mk" data-mk="x" data-cur="3"><span class="tk-kw">var<\/span><\/span>/);
});

test('highlight: sh is an alias of term', () => {
  const src = '$ dotnet build --no-restore';
  assert.ok(Highlight.html(src, 'term').includes('tk-kw'));
  assert.equal(Highlight.html(src, 'sh'), Highlight.html(src, 'term'));
});

test('content: chapter 2 baseline', () => {
  const c = chapters.find((x) => x.chapter.id === 'chapter-02')!;
  assert.equal(c.chapter.minutes, 20);
  assert.deepEqual(c.chapter.sections.map((s) => s.id), ['what-is-a-web-server', 'meet-kestrel', 'reverse-proxy', 'iis-nginx-cloud', 'other-platforms-web']);
  assert.deepEqual(c.slides.map((s) => s.id), [
    'http-round-trip', 'listening-and-connections', 'what-is-kestrel', 'kestrel-in-code', 'why-reverse-proxy', 'load-balancer-flow', 'forwarded-headers',
    'production-layers', 'iis-hosting', 'nginx-reverse-proxy', 'edge-roles-compared', 'server-vs-framework', 'server-code-compared', 'request-journey',
  ]);
});

test('highlight: http request and response lines', () => {
  const out = Highlight.html('GET /api HTTP/1.1\nAccept: application/json\n\nHTTP/1.1 200 OK', 'http');
  assert.match(out, /<span class="tk-kw">GET<\/span>/);
  assert.match(out, /<span class="tk-at">Accept<\/span>/);
  assert.match(out, /<span class="tk-num">200<\/span>/);
});

test('highlight: dockerfile instructions and json keys', () => {
  const df = Highlight.html('FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build\nCOPY --from=build /app .', 'dockerfile');
  assert.match(df, /<span class="tk-kw">FROM<\/span>/);
  assert.match(df, /<span class="tk-kw">AS<\/span>/);
  assert.match(df, /<span class="tk-at">--from=build<\/span>/);
  const js = Highlight.html('{ "Default": "Host=db" }', 'json');
  assert.match(js, /<span class="tk-at">"Default"<\/span>/);
  assert.match(js, /<span class="tk-str">"Host=db"<\/span>/);
});
