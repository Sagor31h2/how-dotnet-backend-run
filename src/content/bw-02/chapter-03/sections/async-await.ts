import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, canvas, support } = Diagram;

// Shared timeline geometry for the sync and async slides: 6 units of 200px from x 160.
const TX = 160, TU = 200;
const seg = (y: number, a: number, b: number, cls: string, label: string, step: number, cur?: string) => node({
  x: TX + a * TU, y, w: (b - a) * TU - 6, h: 52, cls, html: `<span class="sub" style="font-size:21px">${label}</span>`, step, cur: cur ?? null,
});
const lanes = (step: number) => [
  text({ x: 0, y: 274, w: 150, html: '<b>Thread 7</b>', step }),
  text({ x: 0, y: 354, w: 150, html: '<b>Database</b>', step }),
  edge({ from: [TX, 430], to: [TX + 6 * TU, 430], step, label: 'time', ly: 16 }),
];

const SYNC = `public Product GetProduct(int id)
{
    return [[mark q cur=3]]_repository.GetProduct(id)[[/mark]];
}`;

const syncExecution: Slide = {
  id: 'sync-execution',
  title: 'Synchronous: the thread waits too',
  subtitle: 'A blocking call holds its thread for the whole wait.',
  minutes: 1.5,
  steps: [
    'A synchronous endpoint method.',
    'Thread 7 starts running it.',
    'GetProduct sends a query and blocks until the database answers.',
    'Thread 7 is held for the whole wait, doing nothing else.',
    'The answer arrives; thread 7 continues and returns the product.',
    'Under load: one held thread for every request that is waiting.',
  ],
  notes: {
    explain: 'Baseline. A synchronous repository call sends the query and blocks the calling thread until the result comes back. On the timeline the thread is busy for a moment, then held and idle for the entire database round trip, then busy again.',
    points: [
      'Blocking: the call does not return until the work is done, so the thread cannot do anything else.',
      'The CPU is not working during the wait; the thread is simply parked.',
      'Fine for a script or a console tool. Costly in a server under load: every waiting request holds a pool thread.',
      'When all pool threads are blocked, new work queues while the pool slowly adds threads: ThreadPool starvation.',
      'Live demo (60 s): an endpoint using Thread.Sleep(500) as a fake blocking query, hit with a load tool (bombardier, k6 or hey); latency climbs while CPU stays low.',
    ],
    example: 'A synchronous EF Core call such as db.Products.Find(id) blocks exactly like this; FindAsync is the async version.',
    clarify: 'Synchronous code is not wrong by definition. It is a problem when it blocks on I/O in code that serves many concurrent requests.',
    time: '1.5 min: 50s the timeline, 40s what it means under load.',
    transition: 'Now the same method, asynchronous.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 760, h: 224, file: 'ProductService.cs', badge: 'sync', lang: 'csharp', src: SYNC, step: 1 }),
    node({ x: 820, y: 0, w: 620, h: 224, cls: 'notice', step: 4, html: '<b>Held, not working</b><span class="sub">While blocked, thread 7 cannot serve any other request.</span>' }),
    ...lanes(2),
    seg(260, 0, 1, 'cur', 'runs endpoint', 2),
    seg(340, 1, 5, 'band', 'query running', 3),
    seg(260, 1, 5, 'dashed', 'blocked: waiting for the database', 4, '4'),
    seg(260, 5, 6, 'cur', 'returns', 5),
    text({ x: 0, y: 470, w: 1440, html: 'One held thread for every waiting request.', step: 6 }),
  ]) + support('Synchronous I/O: the thread waits as long as the database does.'),
};

const ASYNC = `public [[mark as cur=3]]async[[/mark]] [[mark tk cur=2]]Task<Product?>[[/mark]] GetProductAsync(int id)
{
    return [[mark aw cur=4]]await[[/mark]] [[mark q cur=5]]_repository.GetProductAsync(id)[[/mark]];
}`;
const PARTS = [
  ['Task<Product?>', 'a future result'],
  ['async', 'lets the method use await'],
  ['await', 'suspend if not complete yet'],
  ['GetProductAsync', 'starts real async I/O'],
];

const asyncExecution: Slide = {
  id: 'async-execution',
  title: 'Asynchronous: the method waits, the thread does not',
  subtitle: 'Same query, same wait. The thread is free during it.',
  minutes: 1.5,
  steps: [
    'The same method, asynchronous.',
    'Task<Product?>: the caller gets a future result.',
    'async: the method may use await; the compiler rewrites it.',
    'await: if the result is not ready, the method suspends and returns its Task.',
    'GetProductAsync starts the query with real asynchronous I/O.',
    'The thread runs, starts the query, and is free during the wait.',
    'When the result arrives, a pool thread resumes the method. Same total time; no thread held.',
  ],
  notes: {
    explain: 'Read the signature left to right. Task<Product?> is the promise the caller gets. async lets the method use await and makes the compiler restructure it. await checks the task: if it is complete, carry on; if not, the method suspends, its Task goes back up the call chain, and the thread returns to the pool. When the database replies, the rest of the method runs as a continuation on a pool thread.',
    points: [
      'async does not create a thread and does not make anything run in the background by itself.',
      'await on an incomplete task returns control to the caller; the rest of the method is scheduled as a continuation.',
      'If the awaited task is already complete, execution continues synchronously, with no suspension.',
      'The database still takes the same time. The win is that no thread is held during the wait.',
      'In ASP.NET Core the continuation runs on any ThreadPool thread, so the thread ID can change.',
      'Product? : the product may not exist; returning null becomes a 404 in the endpoint.',
    ],
    example: 'EF Core: return await db.Products.FindAsync(id); Dapper: await connection.QuerySingleOrDefaultAsync<Product>(sql, new { id }).',
    clarify: 'Async is not faster for a single request. It is cheaper while waiting, which lets the server keep more requests in flight with the same threads.',
    time: '1.5 min: 50s the keywords, 40s the timeline.',
    transition: 'Let us slow that wait right down and watch the request, the thread and the database separately.',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 760, h: 224, file: 'ProductService.cs', badge: 'async', lang: 'csharp', src: ASYNC, step: 1 })];
    PARTS.forEach(([title, sub], i) => items.push(node({ x: 800, y: i * 58, w: 640, h: 50, cls: 'band', title, sub, step: i + 2, cur: String(i + 2) })));
    items.push(
      ...lanes(6),
      seg(260, 0, 1, 'cur', 'starts query', 6),
      seg(340, 1, 5, 'band', 'query running', 6),
      seg(260, 1, 5, 'dashed', 'free: runs other requests', 6, '6'),
      seg(260, 5, 6, 'cur', 'resumes', 7, '7'),
      text({ x: 0, y: 470, w: 1440, html: 'Same wait. <b>No thread held</b> during it.', step: 7 }),
    );
    return canvas(items) + support('<b>await</b> releases the thread, not the request.');
  },
};

const LANE = [['Request', 20, 'logical operation'], ['Worker thread', 180, 'pool threads'], ['Database', 340, 'external system']] as const;
const X = 220, W = 1220;
const at = (u: number) => X + u * (W / 12);

const awaitTimeline: Slide = {
  id: 'await-timeline',
  title: 'What happens during await',
  subtitle: 'Three things to watch: the request, the thread and the database.',
  minutes: 2,
  steps: [
    'A request arrives. ASP.NET Core runs the endpoint on a pool thread.',
    'The endpoint starts an async database query.',
    'await: the result is not ready, so the method suspends.',
    'The request is still in progress, waiting for its result.',
    'The thread is released: it runs other requests meanwhile.',
    'The database completes the query.',
    'The continuation resumes on a pool thread, maybe a different one.',
    'The endpoint finishes and the HTTP response is sent.',
  ],
  notes: {
    explain: 'The key picture of the chapter. Keep three lanes apart. The request is a logical operation: it is in progress from arrival to response. The worker thread is borrowed only while there is code to run. The database does the slow part. During the await the request is waiting, the database is working, and the thread is somewhere else entirely.',
    points: [
      'ASP.NET Core runs endpoint code on ThreadPool threads.',
      'Starting the query sends it over the network and returns an incomplete Task.',
      'await on that Task suspends the method; the call chain returns and the thread goes back to the pool.',
      'The request is not finished and not lost: its state lives in the async state machine on the heap.',
      'When the OS reports the socket has data, the driver completes the Task and the continuation is queued to the pool.',
      'Any free pool thread can run the continuation. In ASP.NET Core there is no SynchronizationContext forcing the original thread.',
      'Ask the room: "During the wait, how many threads is this request using?" (None.)',
    ],
    example: 'Logging Environment.CurrentManagedThreadId before and after await in an endpoint often prints two different IDs for the same request.',
    clarify: 'The request is not "paused on a thread". It is a set of objects on the heap waiting for a completion signal. Only the thread is released.',
    time: '2 min: about 15s per step.',
    transition: 'Where does the request\'s state live while no thread runs it? In a state machine the compiler builds.',
  },
  render: () => {
    const items = [];
    LANE.forEach(([title, y, sub]) => items.push(text({ x: 0, y: y + 10, w: 200, html: `<b>${title}</b><br><span style="font-size:18px">${sub}</span>`, step: 1 })));
    const s = (lane: number, a: number, b: number, cls: string, label: string, step: number, cur?: string) => node({
      x: at(a), y: LANE[lane][1], w: at(b) - at(a) - 6, h: 70, cls, html: `<span class="sub" style="font-size:19px">${label}</span>`, step, cur: cur ?? null,
    });
    items.push(
      s(0, 0, 2, 'band', 'endpoint runs', 1),
      s(1, 0, 2, 'cur', 'thread 4 runs endpoint', 1),
      edge({ from: [at(2) - 20, 250], to: [at(2) - 20, 340], step: 2, cls: 'accent', label: 'start query', lx: 70, ly: 0 }),
      s(2, 2, 8, 'band', 'query running', 2, '2,6'),
      s(0, 2, 8, 'dashed', 'await: request still in progress', 3, '4'),
      s(1, 2, 8, 'dashed', 'thread 4 free: runs other requests', 5, '5'),
      edge({ from: [at(8) + 20, 340], to: [at(8) + 20, 250], step: 6, cls: 'accent', label: 'complete', lx: 60, ly: 0 }),
      s(1, 8, 10, 'cur', 'thread 9 resumes', 7, '7'),
      s(0, 8, 10, 'band', 'continuation', 7),
      s(0, 10, 12, 'band', 'response sent', 8, '8'),
    );
    return canvas(items) + support(
      { html: 'The request waits. The database works. The thread is free.', until: 8 },
      { html: 'Request in progress the whole time; a thread only while code runs.', step: 8 },
    );
  },
};

const STATES = [
  ['State 0 · start', 'run until the first await; start the query', 3],
  ['State 1 · await', 'not complete: save state, return to caller', 4],
  ['State 2 · resume', 'completion calls MoveNext; continue after await', 5],
  ['State 3 · return', 'set the result on the Task', 6],
] as const;

const stateMachine: Slide = {
  id: 'state-machine',
  title: 'What the compiler builds',
  subtitle: 'An async method becomes a state machine.',
  minutes: 1.5,
  steps: [
    'Your async method.',
    'The C# compiler rewrites it into a hidden state machine type.',
    'State 0: run until the first await and start the operation.',
    'State 1: the task is incomplete, so save the state and return to the caller.',
    'State 2: on completion, MoveNext resumes right after the await.',
    'State 3: the return value completes the method\'s Task.',
    'If the awaited task is already complete, there is no suspension: it keeps running.',
  ],
  notes: {
    explain: 'There is no magic thread behind await. The compiler turns the method into a small object with a state number and fields for the locals. Each time it runs (MoveNext) it jumps to the current state, runs until the next await, and either continues or saves its state and returns. That object is what lives on the heap while the request waits.',
    points: [
      'The compiler generates a type implementing IAsyncStateMachine, with a MoveNext method.',
      'Locals that live across an await become fields, so they survive while no thread runs the method.',
      'Each await is a possible exit point and a resume point.',
      'The awaiter registers the continuation: "call MoveNext when you complete".',
      'A completed task at an await means no suspension and no thread switch.',
      'Do not show the generated code in class; it is long and not needed. Tools like SharpLab can show it if someone asks.',
    ],
    example: 'A method with three awaits has up to three suspension points. If all three tasks are already complete (say, cached), it runs straight through like synchronous code.',
    clarify: 'The state machine is not a thread and does not run anything by itself. It is data plus a MoveNext method that some thread calls.',
    time: '1.5 min: 20s per state, 20s the fast path.',
    transition: 'Now scale it up: many requests, all awaiting.',
  },
  render: () => {
    const items = [
      code({ x: 0, y: 0, w: 600, h: 260, file: 'ProductService.cs', lang: 'csharp', src: 'async Task<Product?> GetAsync(int id)\n{\n    var p = await _repo.GetAsync(id);\n    return p;\n}', step: 1 }),
      edge({ from: [600, 130], to: [680, 130], step: 2, label: 'compiler', ly: -26 }),
      node({ x: 680, y: 0, w: 760, h: 510, cls: 'region', sub: 'compiler-generated state machine', step: 2 }),
      node({ x: 0, y: 310, w: 600, h: 150, cls: 'notice', step: 7, html: '<b>Fast path</b><span class="sub">Task already complete at the await? No suspension: the method keeps running.</span>' }),
    ];
    STATES.forEach(([title, sub, step], i) => {
      items.push(node({ id: `s${i}`, x: 720, y: 56 + i * 112, w: 680, h: 80, cls: 'left', title, sub, step, cur: String(step) }));
      if (i) items.push(edge({ from: `s${i - 1}.b`, to: `s${i}.t`, step }));
    });
    return canvas(items) + support('State lives in an object on the heap, not on a waiting thread.');
  },
};

// [label, start, waitFrom, waitTo, end, waits on]
const REQ: [string, number, number, number, number, string][] = [
  ['A', 0, 1, 6, 7, 'DB query'],
  ['B', 1, 2, 5, 6, 'HTTP call'],
  ['C', 2, 3, 8, 9, 'DB query'],
];
// [thread row, from, to, request, step]
const RUNS: [number, number, number, string, number][] = [
  [0, 0, 1, 'A start', 1], [1, 1, 2, 'B start', 2], [0, 2, 3, 'C start', 3],
  [0, 5, 6, 'B resume', 5], [1, 6, 7, 'A resume', 5], [0, 8, 9, 'C resume', 5],
];
const MU = 120, MX = 200;

const manyAwaits: Slide = {
  id: 'many-awaits',
  title: 'Many requests, few threads',
  subtitle: 'Threads run whatever is runnable; waiting requests need none.',
  minutes: 1.5,
  steps: [
    'Request A starts a database query and awaits.',
    'Request B starts an HTTP call and awaits.',
    'Request C starts a database query and awaits.',
    'All three are waiting. No thread is busy for any of them.',
    'Results arrive: B, then A, then C resume on whichever thread is free.',
    'More concurrent I/O-bound requests per thread. Each request is not faster.',
  ],
  notes: {
    explain: 'Put several requests on one timeline, with the pool threads underneath. Threads only appear where there is code to run: the start of each request and its continuation. During the waits, the thread rows are empty. Two threads served three requests; with real numbers it is a handful of threads serving thousands of waiting requests.',
    points: [
      'Runnable work: code that can execute right now. Waiting work: an incomplete Task, held on the heap.',
      'The ThreadPool only needs enough threads for the runnable work, not for the waiting requests.',
      'This is how ASP.NET Core serves many concurrent I/O-bound requests with relatively few threads.',
      'Order of completion depends on the external systems, not on the order requests arrived.',
      'Each request takes as long as its database or API call takes. Async does not shorten that.',
    ],
    example: 'An API with 2,000 in-flight requests waiting on a slow partner API can run on a few dozen pool threads with async calls. With blocking calls it would need about 2,000 threads.',
    clarify: 'Async does not make an individual operation faster. The benefit is resource use and scalability while waiting.',
    time: '1.5 min: 45s the three starts, 45s the resumes and the lesson.',
    transition: 'All of this assumed the work was waiting. What if the work is the CPU itself?',
  },
  render: () => {
    const items = [];
    REQ.forEach(([l, a, w0, w1, e, on], r) => {
      const y = 10 + r * 60, step = r + 1;
      items.push(
        text({ x: 0, y: y + 8, w: 190, html: `<b>Request ${l}</b>`, step }),
        node({ x: MX + a * MU, y, w: (w0 - a) * MU - 4, h: 44, cls: 'band', html: '<span class="sub" style="font-size:20px">start</span>', step }),
        node({ x: MX + w0 * MU, y, w: (w1 - w0) * MU - 4, h: 44, cls: 'dashed', html: `<span class="sub" style="font-size:20px">wait · ${on}</span>`, step, cur: '4' }),
        node({ x: MX + w1 * MU, y, w: (e - w1) * MU - 4, h: 44, cls: 'band', html: '<span class="sub" style="font-size:20px">resume</span>', step: 5, d: (w1 - 5) * 300 }),
      );
    });
    items.push(text({ x: 0, y: 214, cls: 'lane', html: 'ThreadPool', step: 1 }));
    [0, 1].forEach((t) => items.push(text({ x: 0, y: 258 + t * 60, w: 190, html: `<b>Thread ${t + 1}</b>`, step: 1 })));
    RUNS.forEach(([t, a, b, label, step]) => items.push(node({ x: MX + a * MU, y: 250 + t * 60, w: (b - a) * MU - 4, h: 44, cls: 'cur', html: `<span class="sub" style="font-size:17px">${label}</span>`, step, d: step === 5 ? (a - 5) * 300 : 0 })));
    items.push(
      node({ x: MX + 3 * MU, y: 250, w: 2 * MU - 4, h: 104, cls: 'ghost', html: '<span class="sub" style="font-size:18px">no thread busy for A, B, C</span>', step: 4, until: 5 }),
      text({ x: 0, y: 410, w: 1440, cls: 'big mid', html: 'More requests in flight per thread. <span class="accent">Not faster per request.</span>', step: 6 }),
    );
    return canvas(items) + support('Threads handle runnable work. Waiting requests are just Tasks on the heap.');
  },
};

export const section: Section = {
  id: 'async-await', title: 'Async and Await: What Actually Happens?', minutes: 8, slides: [syncExecution, asyncExecution, awaitTimeline, stateMachine, manyAwaits],
};
