import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, button, raw, packet, canvas, support } = Diagram;

const IO = [['Application', 'your code runs briefly', ''], ['Start I/O', 'query, request, read', ''], ['Wait', 'database · API · disk', 'dashed'], ['Continue', 'continuation runs', '']];
const CPU = [['CPU work', 'your code runs', ''], ['Execute', 'no waiting', ''], ['Compute', 'a core stays busy', 'cur'], ['Return result', 'done', '']];

const column = (x: number, rows: string[][], step: number, prefix: string) => rows.flatMap(([title, sub, cls], i) => {
  const out = [node({ id: `${prefix}${i}`, x, y: 40 + i * 88, w: 380, h: 66, cls: `band ${cls}`, title, sub, step, d: i * 200 })];
  if (i) out.push(edge({ id: `${prefix}e${i}`, from: `${prefix}${i - 1}.b`, to: `${prefix}${i}.t`, step, d: i * 200 }), packet({ edge: `${prefix}e${i}`, step, d: i * 300 }));
  return out;
});

const ioVsCpu: Slide = {
  id: 'io-vs-cpu',
  title: 'I/O-bound vs CPU-bound',
  subtitle: 'Waiting on something else, or busy computing.',
  minutes: 1.5,
  steps: [
    'I/O-bound: start the operation, wait for an external system, continue.',
    'Examples: database queries, HTTP calls, file reads, network traffic.',
    'Use naturally asynchronous APIs: no thread held during the wait.',
    'CPU-bound: execute instructions and consume CPU time until done.',
    'Examples: image processing, large calculations, compression, transformations.',
    'async does not speed up CPU work. Task.Run moves it; more threads do not add cores.',
  ],
  notes: {
    explain: 'Classify work by what it spends time on. I/O-bound work mostly waits for a database, a network or a disk; async I/O lets the thread go during that wait. CPU-bound work keeps a core busy the whole time; there is nothing to wait for, so async cannot help it. It needs CPU time, full stop.',
    points: [
      'I/O-bound: the bottleneck is outside your process. Prefer the Async API of the library (FindAsync, GetAsync, ReadAsync).',
      'CPU-bound: the bottleneck is your own computation. Make the algorithm cheaper, cache results, or spread it over cores where that helps.',
      'Wrapping CPU work in async/await changes nothing about how long it runs.',
      'Task.Run moves CPU work to a pool thread, which helps keep a UI thread responsive. In a server, the CPU time is spent either way.',
      'More threads than cores does not add CPU capacity; it adds context switching.',
      'Live demo (45 s): time a SHA-256 hash of a large file with and without async wrapping; same duration, CPU at one core.',
    ],
    example: 'Generating a PDF invoice is CPU-bound; sending it by email is I/O-bound. The same endpoint can contain both, so treat each part on its own terms.',
    clarify: 'Many operations mix both. A database query is I/O-bound for your app but CPU-bound on the database server.',
    time: '1.5 min: 40s I/O, 40s CPU, 10s the rule.',
    transition: 'With that distinction in mind, here are the mistakes that hurt real ASP.NET Core apps.',
  },
  render: () => {
    const items = [
      text({ x: 0, y: 0, cls: 'lane', html: 'I/O-bound', step: 1 }),
      text({ x: 740, y: 0, cls: 'lane', html: 'CPU-bound', step: 4 }),
      ...column(0, IO, 1, 'i'),
      ...column(740, CPU, 4, 'c'),
      node({ x: 410, y: 40, w: 290, h: 330, cls: 'panel', step: 2, html: '<b>Examples</b><div class="row">database queries</div><div class="row">HTTP API calls</div><div class="row">file reads</div><div class="row">network traffic</div>' }),
      node({ x: 1150, y: 40, w: 290, h: 330, cls: 'panel', step: 5, html: '<b>Examples</b><div class="row">image processing</div><div class="row">large calculations</div><div class="row">compression</div><div class="row">data transformations</div>' }),
      node({ x: 0, y: 392, w: 700, h: 110, cls: 'notice', step: 3, html: '<b>Use async APIs</b><span class="sub">The thread is free while the external system works.</span>' }),
      node({ x: 740, y: 392, w: 700, h: 110, cls: 'notice', step: 6, html: '<b>Needs CPU time</b><span class="sub">async does not speed it up. More threads do not add cores.</span>' }),
    ];
    return canvas(items) + support('Ask first: is this code waiting, or computing?');
  },
};

const MISTAKES: [string, string, string, string][] = [
  ['result', '.Result', 'Blocking.cs', `// ✗ blocks this thread until the query finishes
var product = [[mark m cur=1]]GetProductAsync(10).Result[[/mark]];

// ✓ await instead
product = await GetProductAsync(10);`],
  ['wait', '.Wait()', 'Blocking.cs', `// ✗ same problem: the thread waits, idle
[[mark m cur=2]]GetProductAsync(10).Wait()[[/mark]];

// ✓ await instead
await GetProductAsync(10);`],
  ['run', 'Task.Run I/O', 'Repository.cs', `// ✗ still a blocking query, on another pool thread
var product = [[mark m cur=3]]await Task.Run(
    () => repository.GetProduct(10))[[/mark]];

// ✓ use the real async API
var product = await repository.GetProductAsync(10);`],
  ['all', 'async all', 'Pricing.cs', `// ✗ async adds a state machine, gains nothing
public [[mark m cur=4]]async Task<decimal>[[/mark]] AddTaxAsync(decimal price)
{
    return await Task.FromResult(price * 1.2m);
}

// ✓ pure calculation: keep it synchronous
public decimal AddTax(decimal price) => price * 1.2m;`],
  ['ok', 'Do this', 'Program.cs', `// async all the way, from endpoint to database
app.MapGet("/products/{id}", [[mark m cur=5]]async[[/mark]] (int id, AppDb db) =>
    [[mark m2 cur=5]]await db.Products.FindAsync(id)[[/mark]]
        is { } p ? Results.Ok(p) : Results.NotFound());`],
];
const WHY: Record<string, string> = {
  result: '<b>Blocks a pool thread</b><span class="sub">The thread waits for the query to finish. Under load, enough of these starve the ThreadPool: new requests queue while threads sit idle.</span>',
  wait: '<b>Same as .Result</b><span class="sub">.Wait() blocks the calling thread in exactly the same way. In UI apps and old ASP.NET it can also deadlock.</span>',
  run: '<b>Not real async I/O</b><span class="sub">The synchronous query still blocks a thread, just a different one, plus extra scheduling. Use the library\'s Async method.</span>',
  all: '<b>Async is not free</b><span class="sub">Pure calculations and in-memory work gain nothing from async. Keep them synchronous and simple.</span>',
  ok: '<b>Practical guidance</b><span class="sub">Async APIs for I/O. Async all the way up. No .Result or .Wait() in request code. Task.Run only for CPU work. A Task is not a thread.</span>',
};
const tabSteps = ['result', 'result', 'wait', 'run', 'all', 'ok'];

const mistakes: Slide = {
  id: 'async-mistakes',
  title: 'Common async mistakes',
  subtitle: 'Four patterns that hurt servers under load, and what to do instead.',
  minutes: 2.5,
  steps: [
    'Mistake 1: blocking on .Result.',
    'Mistake 2: blocking on .Wait().',
    'Mistake 3: wrapping a synchronous database call in Task.Run.',
    'Mistake 4: making pure calculations async.',
    'What to do: async all the way for I/O, synchronous for pure computation.',
  ],
  notes: {
    explain: 'Walk the tabs. The first three all end with a pool thread blocked on I/O; the fourth adds overhead for nothing. The last tab is the practical guidance to leave on screen.',
    points: [
      '.Result and .Wait() block the calling thread until the task completes. Microsoft\'s ASP.NET Core best practices say not to block asynchronous execution this way.',
      'Related habits: pass the CancellationToken (HttpContext.RequestAborted) down so abandoned requests stop work; avoid async void and fire-and-forget; do not run Task.WhenAll on queries that share one DbContext, because it is not thread-safe.',
      'ThreadPool starvation: when many pool threads are blocked, new work waits in the queue and the pool adds threads only gradually. Symptoms: rising latency, low CPU.',
      'ASP.NET Core has no SynchronizationContext, so .Result usually does not deadlock there as it can in UI apps or classic ASP.NET. It still blocks a thread.',
      'Task.Run around a synchronous query: the query still blocks a thread. ASP.NET Core guidance also says not to call Task.Run and immediately await it.',
      'Async has a cost: a state machine and usually an allocation. For pure, fast, in-memory code it is overhead with no benefit.',
      'Async all the way: once a method awaits I/O, its callers should be async too, up to the endpoint.',
      'Live demo (60 s): an endpoint using .Result on Task.Delay(500) versus one using await, under a load tool; compare requests per second and the ThreadPool queue in dotnet-counters.',
    ],
    example: 'A classic production incident: a library offers only GetAsync, someone calls GetAsync().Result in a constructor or filter, and under peak traffic the API stops responding while CPU stays low.',
    clarify: 'Not every synchronous call is a bug, and not every method should be async. Sync over I/O in request code is the problem; sync over pure computation is fine.',
    time: '2.5 min: 30s per mistake, 30s on the guidance.',
    transition: 'Let us put the whole chapter on one picture.',
  },
  onStep: (el, step, setView) => setView(el, 'tab', tabSteps[step]),
  render: () => {
    const items = MISTAKES.map(([key, label], i) => button({ x: i * 178, y: 0, w: 170, h: 56, label, set: `tab:${key}`, cls: `tab${key === 'ok' ? ' accent' : ''}`, step: 1 }));
    items.push(
      code({ x: 0, y: 76, w: 880, h: 444, step: 1, variants: MISTAKES.map(([key, , file, src]) => ({ show: `tab:${key}`, file, lang: 'csharp', src })) }),
      raw({ html: `<div class="stack" style="position:absolute;left:920px;top:0;width:520px" data-step="1">${Object.entries(WHY).map(([k, v]) => `<div class="node notice" style="position:relative;min-height:300px" data-show="tab:${k}">${v}</div>`).join('')}</div>` }),
    );
    return canvas(items) + support(
      { html: 'Blocking on async code wastes the thread that async was meant to free.', until: 5 },
      { html: '<b>I/O:</b> async all the way. <b>CPU:</b> plain code, Task.Run only when it helps.', step: 5 },
    );
  },
};

const JOURNEY = [
  ['Request', 'HTTP request arrives', 1], ['Endpoint', 'runs on a pool thread', 1], ['Async I/O', 'starts the query', 2], ['Database', 'query runs', 2],
  ['Await', 'thread does other work', 3], ['Completes', 'result arrives', 4], ['Resume', 'continuation on a pool thread', 4], ['Response', 'HTTP response sent', 4],
] as const;
const TW = 156, TG = 27;

const asyncJourney: Slide = {
  id: 'async-journey',
  title: 'One async request, end to end',
  subtitle: 'The request waits; the thread does not.',
  minutes: 1,
  steps: [
    'A request reaches the endpoint, running on a pool thread.',
    'The endpoint starts async I/O; the external system does the work.',
    'Await: the thread is released and does other work.',
    'The operation completes, the continuation resumes, the response is sent.',
    'The thread was only needed while code was running.',
  ],
  notes: {
    explain: 'Replay the chapter on one line. Above, the request path. Below, the thread lane: busy, free, busy. If learners remember one picture, it is this one.',
    points: [
      'The request is in progress from arrival to response.',
      'A pool thread is used only while there is code to run: before the await and after it.',
      'During the wait the request is a Task and a state machine on the heap.',
      'That is why ASP.NET Core can serve many concurrent I/O-bound requests with a modest number of threads.',
    ],
    example: 'GET /products/42: endpoint starts FindAsync, awaits, the thread serves other requests for 20 ms, the result arrives, a pool thread writes the 200 OK.',
    clarify: 'Different thread before and after await is normal and harmless in ASP.NET Core.',
    time: '1 min.',
    transition: 'And the vocabulary that goes with it.',
  },
  render: () => {
    const items = [];
    JOURNEY.forEach(([title, sub, step], i) => {
      items.push(node({ id: `j${i}`, x: i * (TW + TG), y: 0, w: TW, h: 120, cls: i === 4 ? 'dashed sm' : 'sm', title, sub, step, cur: String(step) }));
      if (i) items.push(edge({ id: `je${i}`, from: `j${i - 1}.r`, to: `j${i}.l`, step }), packet({ edge: `je${i}`, step, d: (i % 4) * 200 }));
    });
    const x = (i: number) => i * (TW + TG);
    items.push(
      text({ x: 0, y: 160, cls: 'lane', html: 'Thread', step: 1 }),
      node({ x: 0, y: 200, w: x(2) + TW, h: 52, cls: 'cur', html: '<span class="sub" style="font-size:19px">busy: runs code</span>', step: 1 }),
      node({ x: x(3), y: 200, w: x(5) - x(3) + TW, h: 52, cls: 'dashed', html: '<span class="sub" style="font-size:19px">free: other requests</span>', step: 3, cur: '3' }),
      node({ x: x(6), y: 200, w: x(7) - x(6) + TW, h: 52, cls: 'cur', html: '<span class="sub" style="font-size:19px">busy: resumes</span>', step: 4 }),
      text({ x: 0, y: 300, w: 1440, cls: 'big mid', html: 'A thread is needed only while code runs.<br><span class="accent">Waiting needs no thread.</span>', step: 5 }),
    );
    return canvas(items) + support('Async I/O frees the thread during the wait. The request itself keeps going.');
  },
};

const CONCEPTS_A = [
  ['Process', 'Running application instance'],
  ['Thread', 'Execution path scheduled by the OS'],
  ['Task', 'An operation and its completion'],
  ['ThreadPool', 'Reusable worker threads managed by .NET'],
  ['async/await', 'Language features for asynchronous code'],
];
const CONCEPTS_B = [
  ['Concurrency', 'Operations progressing over overlapping time'],
  ['Parallelism', 'Operations executing at the same instant'],
  ['I/O-bound', 'Mostly waiting for external systems'],
  ['CPU-bound', 'Mostly consuming CPU time'],
];
const table = (rows: string[][], left: number, step: number) => `<div class="cmp" style="left:${left}px;width:700px">`
  + `<div class="row head" data-step="${step}" style="grid-template-columns:200px 1fr;font-size:21px"><span>Concept</span><span class="r">Meaning</span></div>`
  + rows.map(([k, v], i) => `<div class="row" data-step="${step}" style="grid-template-columns:200px 1fr;font-size:21px;min-height:56px;--d:${i * 120}ms"><span class="k">${k}</span><span class="r">${v}</span></div>`).join('')
  + '</div>';

const concepts: Slide = {
  id: 'async-concepts',
  title: 'Recap: the vocabulary',
  subtitle: 'Nine words to use precisely from now on.',
  minutes: 1,
  steps: [
    'Process, thread, Task, ThreadPool, async/await.',
    'Concurrency, parallelism, I/O-bound, CPU-bound.',
    'Next: inside an ASP.NET Core application.',
  ],
  notes: {
    explain: 'Close by naming the concepts precisely. Read each row once; the point is that these words are not interchangeable.',
    points: [
      'A Task is not a thread; a thread is not a core; concurrency is not parallelism.',
      'async/await is for waiting efficiently; Task.Run and Parallel are for using CPU.',
      'ThreadPool threads run request code in ASP.NET Core; blocking them is the main way to hurt scalability.',
      'Hand-off: Chapter 4 opens an ASP.NET Core application and looks at what runs inside it.',
    ],
    example: 'Code review phrase to adopt: "this call is I/O-bound, use the async API" or "this is CPU-bound, async will not help".',
    clarify: 'If someone asks "is async multithreading?": async is about not blocking while waiting. It may involve other threads for continuations, but it does not create threads to do the waiting.',
    time: '1 min: 20s per table, 20s hand-off.',
    transition: 'We now understand how requests reach our application and how asynchronous operations allow it to handle concurrent work. Next, let\'s open an ASP.NET Core application and see what happens inside it.',
  },
  render: () => canvas([
    raw({ html: table(CONCEPTS_A, 0, 1) }),
    raw({ html: table(CONCEPTS_B, 740, 2) }),
    text({ x: 740, y: 330, cls: 'pill accent', html: 'Next: Chapter 4', step: 3 }),
    text({ x: 740, y: 390, w: 700, html: 'Open an ASP.NET Core application and see <b>what happens inside it</b>.', step: 3 }),
  ]) + support(
    { html: 'Precise words, precise thinking: Task ≠ thread, concurrency ≠ parallelism.', until: 3 },
    { html: 'Requests reach the app; async lets it handle them concurrently.', step: 3 },
  ),
};

export const section: Section = {
  id: 'io-cpu-and-mistakes', title: 'I/O-Bound vs CPU-Bound and Common Mistakes', minutes: 6, slides: [ioVsCpu, mistakes, asyncJourney, concepts],
};
