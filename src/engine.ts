// Deck engine: renders slide N as a pure function of (slide, step) and wires keyboard, hash, chrome.
import { Nav } from './nav.ts';
import { Diagram } from './diagram.ts';
import type { Chapter, Course, DeckElement, NavState, Slide } from './types.ts';

const { esc } = Diagram;
const pad = (n: number) => String(n).padStart(2, '0');
const byId = (id: string) => document.getElementById(id)!;
const setCurrent = (n: Element, on: boolean) => (on ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current'));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// "3", "3-5", "2,6-7"
const inRange = (spec: string, step: number) => spec.split(',').some((part) => {
  const [a, b] = part.split('-').map(Number);
  return b === undefined ? step === a : step >= a && step <= b;
});

// Local widget state (tabs, command picker). Views are set absolutely by onStep, overridden by clicks.
function syncViews(el: DeckElement) {
  const has = (spec: string) => spec.split(',').some((p) => { const [k, v] = p.split(':'); return el._views[k] === v; });
  el.querySelectorAll<HTMLElement>('[data-show]').forEach((n) => n.classList.toggle('shown', has(n.dataset.show!)));
  el.querySelectorAll<HTMLElement>('[data-lit]').forEach((n) => n.classList.toggle('cur', has(n.dataset.lit!)));
  el.querySelectorAll<HTMLElement>('[data-set]').forEach((n) => n.classList.toggle('active', has(n.dataset.set!)));
}

export function setView(el: DeckElement, key: string, value: string) {
  el._views[key] = value;
  syncViews(el);
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

function along(pts: number[][], p: number) {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = lens.reduce((a, b) => a + b, 0) * p;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? Math.min(d / lens[i], 1) : 0;
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    }
    d -= lens[i];
  }
  return pts[0];
}

function launch(dot: DeckElement['_q']['dots'][number], pts: number[][], delay: number) {
  const start = performance.now() + delay, dur = 900;
  const tick = (now: number) => {
    const t = (now - start) / dur;
    if (t >= 1) { dot.style.opacity = '0'; return; }
    if (t >= 0) {
      const [x, y] = along(pts, ease(t));
      dot.setAttribute('cx', String(x));
      dot.setAttribute('cy', String(y));
      dot.style.opacity = String(t > 0.85 ? (1 - t) / 0.15 : 1);
    }
    dot._raf = requestAnimationFrame(tick);
  };
  dot._raf = requestAnimationFrame(tick);
}

function applyStep(el: DeckElement, slide: Slide, step: number, animate: boolean) {
  const q = el._q;
  q.dots.forEach((d) => { cancelAnimationFrame(d._raf!); d.style.opacity = '0'; });
  q.step.forEach((n) => n.classList.toggle('on', Number(n.dataset.step) <= step));
  q.until.forEach((n) => n.classList.toggle('off', step >= Number(n.dataset.until)));
  q.dim.forEach((n) => n.classList.toggle('dim', inRange(n.dataset.dim!, step)));
  q.cur.forEach((n) => n.classList.toggle('cur', inRange(n.dataset.cur!, step)));
  if (slide.onStep) slide.onStep(el, step, setView);
  syncViews(el);
  if (animate && !reduced()) {
    q.dots.filter((d) => Number(d.dataset.packetStep) === step).forEach((d) => {
      const edge = el.querySelector<SVGElement>(`[data-edge="${d.dataset.packet}"]`);
      if (edge) launch(d, edge.dataset.pts!.split(' ').map((p) => p.split(',').map(Number)), Number(d.dataset.packetDelay));
    });
  }
}

function notesHtml(s: Slide, n: number) {
  const x = s.notes;
  const sec = (h: string, body: string) => `<section><h3>${h}</h3>${body}</section>`;
  return `<h2>${pad(n + 1)} ${esc(s.title)}<small>${s.minutes} min</small></h2>`
    + `<ol class="nsteps">${s.steps.map((d) => `<li>${esc(d)}</li>`).join('')}</ol>`
    + sec('Explain', `<p>${esc(x.explain)}</p>`)
    + sec('Key points', `<ul>${x.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`)
    + sec('Real-world example', `<p>${esc(x.example)}</p>`)
    + sec('Clarify', `<p>${esc(x.clarify)}</p>`)
    + sec('Time', `<p>${esc(x.time)}</p>`)
    + sec('Transition', `<p class="say">${esc(x.transition)}</p>`);
}

export function mount(course: Course) {
  const stage = byId('stage'), host = byId('host'), notes = byId('notes'), overview = byId('overview');
  const chapters = course.chapters.map((c) => ({ id: c.id, steps: c.sections.flatMap((sec) => sec.slides).map((sl) => sl.steps.length) }));
  let ci = 0, chapter: Chapter, slides: (Slide & { si: number })[], steps: number[];
  let state: NavState = Nav.first();
  let el: DeckElement, shown = -1;

  const fit = () => {
    const vp = byId('viewport');
    const s = Math.min(vp.clientWidth / 1600, vp.clientHeight / 900);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  };

  function renderSlide() {
    const s = slides[state.slide];
    host.innerHTML = `<section class="slide"><h1 class="title">${esc(s.title)}</h1><p class="subtitle">${esc(s.subtitle)}</p><div class="body">${s.render()}</div></section>`;
    el = host.firstElementChild as DeckElement;
    el._views = {};
    const all = <T extends HTMLElement | SVGElement = HTMLElement>(sel: string) => [...el.querySelectorAll<T>(sel)];
    el._q = { step: all('[data-step]'), until: all('[data-until]'), dim: all('[data-dim]'), cur: all('[data-cur]'), dots: all<SVGElement>('[data-packet]') };
    notes.innerHTML = notesHtml(s, state.slide);
    byId('section').textContent = chapter.sections[s.si].title;
  }

  const side = byId('sidebar');
  const chapterButtons = (cls: string) => course.chapters.map((c, i) => `<button type="button" class="${cls}" data-chapter="${i}"${i === ci ? ' aria-current="true"' : ''}><span>${pad(c.number)}</span>${esc(c.title)}</button>`).join('');
  // Built once per chapter so the nav keeps its scroll position; chrome() only toggles classes.
  function buildSidebar() {
    const ch = chapter, outs = ch.outcomes || [];
    const items = ch.sections.map((sec, si) => `<div class="sb-sec"><button type="button" class="sb-item" data-go="${slides.findIndex((s) => s.si === si)}"><i></i><span><b>${esc(sec.title)}</b><small>${pad(si + 1)} · ${sec.minutes} min</small></span></button>`
      + `<div class="sb-slides">${slides.map((s, i) => (s.si === si ? `<button type="button" class="sb-slide" data-go="${i}"><span>${pad(i + 1)}</span>${esc(s.title)}</button>` : '')).join('')}</div></div>`).join('');
    side.innerHTML = `<div class="sb-head"><div class="sb-row"><span class="kicker">Chapter ${pad(ch.number)}</span><span>${ch.minutes} min</span></div>`
      + `<h2><button type="button" class="sb-chap" data-act="chapters" aria-expanded="false" aria-controls="sb-chaps">${esc(ch.title)}</button></h2><div id="sb-chaps" class="sb-chaps" hidden>${chapterButtons('sb-chapter')}</div>`
      + `<div class="sb-bars">${ch.sections.map(() => '<i></i>').join('')}</div><p></p></div><nav class="sb-nav">${items}</nav>`
      + `<div class="sb-foot"><div class="sb-row"><span class="kicker">Learning outcomes</span><span class="sb-done"></span></div>`
      + `<ul>${outs.map(([t, n]) => `<li data-sec="${n}">${esc(t)}</li>`).join('')}</ul></div>`;
  }

  function sidebar(active: number, cur: number) {
    side.querySelectorAll('.sb-item').forEach((b, i) => {
      b.classList.toggle('done', i < active);
      b.classList.toggle('cur', i === active);
      setCurrent(b, i === active);
    });
    side.querySelectorAll('.sb-slide').forEach((b, i) => {
      b.classList.toggle('done', i < cur);
      b.classList.toggle('cur', i === cur);
      setCurrent(b, i === cur);
      if (i === cur) b.scrollIntoView({ block: 'center' });
    });
    side.querySelectorAll('.sb-bars i').forEach((b, i) => b.classList.toggle('on', i <= active));
    side.querySelector('.sb-head p')!.textContent = `${active + 1} of ${chapter.sections.length} sections`;
    const lis = [...side.querySelectorAll<HTMLElement>('.sb-foot li')];
    lis.forEach((li) => li.classList.toggle('on', Number(li.dataset.sec) <= active + 1));
    side.querySelector('.sb-done')!.textContent = `${lis.filter((li) => li.classList.contains('on')).length}/${lis.length}`;
  }

  function buildDots() {
    let k = 0;
    byId('dots').innerHTML = chapter.sections.map((sec) => `<div class="dgroup" title="${esc(sec.title)}">${sec.slides.map(() => {
      const i = k++;
      return `<button type="button" class="dot" data-go="${i}" aria-label="Slide ${i + 1}: ${esc(slides[i].title)}"></button>`;
    }).join('')}</div>`).join('');
  }

  function chrome() {
    const s = slides[state.slide];
    sidebar(s.si, state.slide);
    byId('counter').innerHTML = `<b>${pad(state.slide + 1)}</b> / ${pad(slides.length)} · ${esc(s.title)}`;
    byId('stepi').textContent = state.step ? `step ${state.step}/${s.steps.length}` : '';
    byId('dots').querySelectorAll<HTMLElement>('.dot').forEach((d, i) => {
      d.classList.toggle('cur', i === state.slide);
      d.classList.toggle('done', i < state.slide);
      setCurrent(d, i === state.slide);
      if (i === state.slide) d.style.setProperty('--p', `${(state.step / s.steps.length) * 100}%`);
      else d.style.removeProperty('--p');
    });
    notes.querySelectorAll('.nsteps li').forEach((li, i) => li.classList.toggle('cur', i + 1 === state.step));
    overview.querySelectorAll<HTMLElement>('.ov-card').forEach((c) => c.classList.toggle('cur', Number(c.dataset.go) === state.slide));
    history.replaceState(null, '', Nav.toHash(chapter.id, state));
  }

  function show(next: NavState) {
    const animate = shown === next.slide && next.step === state.step + 1;
    state = next;
    if (shown !== state.slide) { renderSlide(); shown = state.slide; }
    applyStep(el, slides[state.slide], state.step, animate);
    chrome();
  }

  function buildOverview() {
    overview.innerHTML = `<div class="ov-head"><b>${esc(chapter.title)}</b><span>${chapter.minutes} min · ${slides.length} slides</span><button type="button" data-act="overview">Close (Esc)</button></div>`
      + `<div class="ov-tabs">${chapterButtons('ov-tab')}</div>`
      + chapter.sections.map((sec, si) => `<section class="ov-sec"><h3>${esc(sec.title)} <small>${sec.minutes} min</small></h3><div class="ov-grid">${slides.map((s, i) => (s.si === si
        ? `<button type="button" class="ov-card" data-go="${i}"><span>${pad(i + 1)}</span><b>${esc(s.title)}</b><small>${s.minutes} min</small></button>` : '')).join('')}</div></section>`).join('');
  }

  function load(i: number, next: NavState) {
    ci = i;
    chapter = course.chapters[i];
    slides = chapter.sections.flatMap((sec, si) => sec.slides.map((s) => ({ ...s, si })));
    steps = slides.map((s) => s.steps.length);
    shown = -1;
    buildSidebar();
    buildOverview();
    buildDots();
    document.title = `${course.id} Chapter ${chapter.number}: ${chapter.title}`;
    document.querySelector('.crumb')!.textContent = `${course.id} / Chapter ${pad(chapter.number)}`;
    show(next);
  }

  const toggle = (panel: HTMLElement) => { panel.hidden = !panel.hidden; };
  const setChapters = (open: boolean) => {
    byId('sb-chaps').hidden = !open;
    side.querySelector('.sb-chap')!.setAttribute('aria-expanded', String(open));
  };
  const syncNotes = () => { document.documentElement.classList.toggle('notes-open', !notes.hidden); fit(); };
  const go = (n: NavState) => show(n);
  const act: Record<string, () => unknown> = {
    next: () => go(Nav.next(state, steps)),
    prev: () => go(Nav.prev(state, steps)),
    overview: () => toggle(overview),
    notes: () => { toggle(notes); syncNotes(); },
    sidebar: () => { toggle(byId('sidebar')); fit(); },
    chapters: () => setChapters(byId('sb-chaps').hidden === true),
    fullscreen: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()),
  };
  const KEYS: Record<string, string | (() => void)> = {
    ArrowRight: 'next', ' ': 'next', PageDown: 'next', ArrowLeft: 'prev', PageUp: 'prev',
    Home: () => go(Nav.first()), End: () => go(Nav.last(steps)),
    o: 'overview', n: 'notes', f: 'fullscreen', s: 'sidebar',
    Escape: () => {
      if (!overview.hidden) overview.hidden = true;
      else if (!byId('sb-chaps').hidden) setChapters(false);
      else if (!notes.hidden) { notes.hidden = true; syncNotes(); }
      else if (document.fullscreenElement) document.exitFullscreen();
    },
  };

  document.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || target.closest('input,textarea,select,[contenteditable]')) return;
    const run = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!run) return;
    e.preventDefault();
    (typeof run === 'function' ? run : act[run])();
  });

  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-act],[data-go],[data-set],[data-chapter]');
    if (!t) return;
    // Mouse clicks drop focus so Space can't re-click and no focus ring shows on the projector; keyboard keeps it.
    const mouse = e.detail > 0;
    if (mouse) t.blur();
    if (t.dataset.act) act[t.dataset.act]();
    else if (t.dataset.chapter !== undefined) {
      const i = Number(t.dataset.chapter), fromSide = side.contains(t);
      if (i === ci) { setChapters(false); return; }
      load(i, Nav.first());
      if (fromSide && !mouse) side.querySelector<HTMLElement>('.sb-chap')!.focus();
    }
    else if (t.dataset.go !== undefined) { go(Nav.go(steps, Number(t.dataset.go))); overview.hidden = true; }
    else { const [k, v] = t.dataset.set!.split(':'); setView(el, k, v); }
  });

  addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', fit);
  addEventListener('hashchange', () => {
    if (location.hash === Nav.toHash(chapter.id, state)) return;
    const { chapter: c, ...next } = Nav.parseHash(location.hash, chapters);
    if (c !== ci) load(c, next); else show(next);
  });
  fit();
  const { chapter: c0, ...first } = Nav.parseHash(location.hash, chapters);
  load(c0, first);
}
