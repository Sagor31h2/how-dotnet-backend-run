import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, packet, raw, canvas, support } = Diagram;

// [id, title, chapter tag, step]; row 1 ships the app left to right, row 2 serves a request right to left.
const STAGES: [string, string, string, number][] = [
  ['dev', 'Developer', 'ch 1', 1], ['src', 'Source code', 'ch 1', 1], ['pub', 'Build & publish', 'ch 1', 1],
  ['img', 'Docker image', 'ch 5', 2], ['reg', 'Registry', 'ch 5', 2], ['plt', 'Container platform', 'ch 5', 3],
  ['lb', 'Load balancer', 'ch 2', 4], ['ks', 'Kestrel', 'ch 2', 4], ['mw', 'Middleware', 'ch 4', 5],
  ['ep', 'Endpoint', 'ch 4', 5], ['db', 'Async DB / API', 'ch 3', 6], ['res', 'HTTP response', 'ch 2', 7],
];
const CAPS = [
  'A developer writes C#; the SDK builds and publishes it (Chapter 1).',
  'Docker packages the published app into an image and pushes it to a registry.',
  'The platform pulls the image and runs containers with production configuration.',
  'A user request arrives: the load balancer forwards it to Kestrel (Chapter 2).',
  'Middleware runs in order, routing selects the endpoint (Chapter 4).',
  'The endpoint awaits the database: the thread goes back to the pool while it waits (Chapter 3).',
  'The response flows back out through middleware, Kestrel and the load balancer.',
  'Every step emits logs, metrics and traces; health checks tell the platform it is up.',
];
const W = 220, G = 24;
const pos = (i: number) => (i < 6 ? { x: i * (W + G), y: 0 } : { x: (11 - i) * (W + G), y: 150 });

const journey: Slide = {
  id: 'production-journey',
  title: 'The complete journey to production',
  subtitle: 'From a developer\'s laptop to a response in a user\'s browser.',
  minutes: 2,
  steps: CAPS,
  notes: {
    explain: 'This is the whole course on one slide. The top row is how the application gets to production; the bottom row is what happens to every request once it is there. Each box carries the chapter that explained it. End on the observability bar: it runs underneath everything, because operating the system is part of the system.',
    points: [
      'Chapter 1: the SDK compiles C# to IL; the runtime JIT-compiles and runs it inside the container.',
      'Chapter 5: the image is the unit of deployment; the registry and platform move and run it.',
      'Chapter 2: the load balancer or reverse proxy terminates TLS and forwards to Kestrel, which speaks HTTP to the app.',
      'Chapter 4: the middleware pipeline and routing pick the endpoint; DI provides its services.',
      'Chapter 3: await on the database call frees the thread, so a few threads serve many concurrent requests.',
      'Telemetry is generated along the whole path: request logs, duration metrics, spans per hop.',
      'Health checks let the platform and the load balancer decide where requests may go.',
    ],
    example: 'Ask the room: "a user reports a slow page; where on this diagram could the time go?" Every box is a candidate, and the observability bar is how you find out which.',
    clarify: 'The top row happens once per release; the bottom row happens for every single request. Do not confuse deploy time with request time.',
    time: '2 min: about 15s per step.',
    transition: 'One last slide: what all of this adds up to.',
  },
  render: () => {
    const items = STAGES.map(([id, title, tag, step], i) => node({ id, ...pos(i), w: W, h: 100, cls: i === 9 ? 'violet sm' : 'sm', tag, title, step, cur: String(step) }));
    STAGES.slice(1).forEach(([id, , , step], k) => {
      const i = k + 1, prev = STAGES[k][0];
      const [from, to] = i === 6 ? [`${prev}.b`, `${id}.t`] : i < 6 ? [`${prev}.r`, `${id}.l`] : [`${prev}.l`, `${id}.r`];
      items.push(edge({ id: `j${i}`, from, to, step, cls: i >= 6 ? 'accent' : '' }), packet({ edge: `j${i}`, step }));
    });
    items.push(
      node({ id: 'obs', x: 0, y: 300, w: 1440, h: 64, cls: 'violet', title: 'Logs + Metrics + Traces + Health checks', step: 8, cur: '8' }),
      ...['lb', 'mw', 'ep', 'db'].map((id, i) => edge({ from: `${id}.b`, to: [pos(STAGES.findIndex((s) => s[0] === id)).x + W / 2, 300], step: 8, cls: 'dashed', d: i * 120 })),
      text({ x: 0, y: 400, w: 1440, cls: 'caps stack', html: CAPS.map((c, i) => `<p data-cur="${i + 1}">${c}</p>`).join('') }),
    );
    return canvas(items) + support('Ship once, serve every request, observe all of it.');
  },
};

const SUMMARY: [string, string, string][] = [
  ['.NET runtime', 'executes the application', 'Chapter 1'],
  ['Kestrel', 'accepts HTTP traffic', 'Chapter 2'],
  ['Async I/O', 'handles concurrent work efficiently', 'Chapter 3'],
  ['Middleware + endpoints', 'process each request', 'Chapter 4'],
  ['Docker', 'packages the application', 'Chapter 5'],
  ['Infrastructure', 'deploys it and routes traffic', 'Chapter 5'],
  ['Health + observability', 'keep it running and understood', 'Chapter 5'],
];

const closing: Slide = {
  id: 'what-a-backend-is',
  title: 'What a backend really is',
  subtitle: 'Five chapters, one running system.',
  minutes: 1,
  steps: [
    'Seven layers, each from a chapter of this course.',
    'The closing statement.',
  ],
  notes: {
    explain: 'Read the seven rows quickly as a recap, then pause and read the closing statement slowly. The point of the course is that "the backend" is not just the controller code the audience sees in a pull request; it is a stack of pieces that all have to work together.',
    points: [
      'Runtime: the CLR runs IL, manages memory and threads.',
      'Kestrel: accepts connections and parses HTTP, usually behind a proxy or load balancer.',
      'Async I/O: frees threads while waiting, so the server scales with concurrent requests.',
      'Middleware and endpoints: the request pipeline and your code.',
      'Docker and infrastructure: package once, deploy anywhere, route traffic to healthy instances.',
      'Health checks and observability: know whether it works, and why not when it does not.',
    ],
    example: 'Next time a frontend request is slow or a deploy fails, the audience can place the problem: runtime, server, async, pipeline, packaging, infrastructure or operations.',
    clarify: 'Nobody has to master every layer. The goal is to know the layers exist and how they connect, so conversations between frontend, backend and DevOps engineers start from the same picture.',
    time: '1 min: 35s the table, 25s the statement.',
    transition: 'End of BW-02. Open the floor for questions.',
  },
  render: () => {
    const cols = 'grid-template-columns:320px 1fr 160px;gap:0 24px;min-height:44px;font-size:22px';
    const rows = SUMMARY.map(([k, v, c], i) => `<div class="row" data-step="1" style="${cols};--d:${i * 80}ms"><span class="k">${k}</span><span class="r">${v}</span><span class="l">${c}</span></div>`).join('');
    return canvas([
      raw({ html: `<div class="cmp">${rows}</div>` }),
      text({ x: 0, y: 360, w: 1440, cls: 'big', step: 2, html: '“A backend is not just code that handles an HTTP request. It is an application, a runtime, a web server, an execution model, and the infrastructure that keeps everything running.”' }),
    ]) + support({ html: 'Runtime, server, async, pipeline, packaging, infrastructure, operations.', until: 2 }, { html: 'End of BW-02: How Backends Run.', step: 2 });
  },
};

export const section: Section = {
  id: 'journey-to-production', title: 'The Complete Journey to Production', minutes: 3, slides: [journey, closing],
};
