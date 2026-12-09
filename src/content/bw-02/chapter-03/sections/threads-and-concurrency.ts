import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, canvas, support } = Diagram;

const PROCESS = '<b>Process</b><span class="sub">A running instance of a program, with its own virtual address space and OS resources.</span>';
const THREAD = '<b>Thread</b><span class="sub">An execution path the OS schedules onto a CPU core. Many per process.</span>';
const COST = '<b>Threads are not free</b><span class="sub">Each reserves stack memory; switching between them costs CPU time.</span>';

const processAndThreads: Slide = {
  id: 'process-and-threads',
  title: 'Processes and threads',
  subtitle: 'Your .NET app is one process; threads run its code.',
  minutes: 2,
  steps: [
    'A process: a running program with its own address space and OS resources.',
    'The managed heap: objects shared by every thread in the process.',
    'Threads: execution paths the OS schedules onto CPU cores.',
    'The ThreadPool: reusable threads that the runtime manages.',
    'Threads are not free: stack memory and switching cost.',
    'A simplified picture: the runtime has more threads (GC, finalizer, timers).',
  ],
  notes: {
    explain: 'Build the vocabulary before async. A process is the container: memory, handles, sockets. Threads are what actually run code inside it. All threads in a process share the heap, which is why shared data needs care. The ThreadPool is a set of threads the runtime keeps around for reuse.',
    points: [
      'A .NET app runs as one OS process: dotnet MyApp.Api.dll shows up as one PID.',
      'Each process gets its own virtual address space; one process cannot read another\'s memory directly.',
      'A thread has its own stack (locals, call chain) but shares the heap with every other thread in the process.',
      'The OS scheduler decides which thread runs on which core and for how long; it can pause a thread at any time.',
      'Thread costs: stack memory reserved per thread (on the order of a megabyte) and CPU time for context switches.',
      'This diagram is simplified. The runtime also has threads for garbage collection, finalization and timers.',
      'Live demo (30 s): run the app, open Task Manager / htop with threads shown, point at one process with many threads.',
    ],
    example: 'On Linux, ps -T -p <pid> lists the threads of the API process. Even an idle ASP.NET Core app has a few dozen.',
    clarify: 'A thread is not a CPU core. A machine with 8 cores can have thousands of threads; only 8 run at any instant.',
    time: '2 min: 30s process, 30s heap and threads, 30s ThreadPool, 30s cost.',
    transition: 'Threads let several things happen. But "several things at once" has two different meanings.',
  },
  render: () => canvas([
    node({ x: 0, y: 0, w: 860, h: 510, cls: 'region', sub: 'process · MyApp.Api · PID 4182', step: 1 }),
    node({ x: 30, y: 60, w: 380, h: 214, cls: 'band violet', title: 'Managed heap', sub: 'shared objects', step: 2, cur: '2' }),
    node({ x: 450, y: 60, w: 380, h: 62, cls: 'band', title: 'Thread 1', sub: 'own stack', step: 3, cur: '3' }),
    node({ x: 450, y: 136, w: 380, h: 62, cls: 'band', title: 'Thread 2', sub: 'own stack', step: 3, d: 150, cur: '3' }),
    node({ x: 450, y: 212, w: 380, h: 62, cls: 'band', title: 'Thread 3', sub: 'own stack', step: 3, d: 300, cur: '3' }),
    node({ x: 30, y: 310, w: 800, h: 90, cls: 'band', title: 'ThreadPool', sub: 'reusable worker threads, managed by .NET', step: 4, cur: '4' }),
    node({ x: 30, y: 420, w: 800, h: 64, cls: 'band dashed', title: 'Runtime threads', sub: 'GC · finalizer · timers', step: 6 }),
    node({ x: 900, y: 0, w: 540, h: 150, cls: 'panel', step: 1, html: PROCESS }),
    node({ x: 900, y: 175, w: 540, h: 150, cls: 'panel', step: 3, html: THREAD }),
    node({ x: 900, y: 350, w: 540, h: 150, cls: 'notice', step: 5, html: COST }),
  ]) + support(
    { html: 'One process, one heap, many threads. Threads share memory; each has its own stack.', until: 6 },
    { html: 'A simplified model, not a full map of CLR internals.', step: 6 },
  ),
};

const U = 90, X0 = 150;
const bar = (y: number, from: number, to: number, kind: 'work' | 'wait', step: number, d = 0) => node({
  x: X0 + from * U, y, w: (to - from) * U - 6, h: 36, cls: kind === 'work' ? 'cur' : 'dashed',
  html: `<span class="sub" style="font-size:20px">${kind}</span>`, step, d,
});
// [label, [from, to, kind][]] on one core: work slices never overlap
const CONC: [string, [number, number, 'work' | 'wait'][]][] = [
  ['A', [[0, 2, 'work'], [2, 6, 'wait'], [6, 8, 'work']]],
  ['B', [[2, 4, 'work'], [4, 8, 'wait'], [8, 10, 'work']]],
  ['C', [[4, 6, 'work'], [6, 10, 'wait'], [10, 12, 'work']]],
];
const CORE = [[0, 2, 'A'], [2, 4, 'B'], [4, 6, 'C'], [6, 8, 'A'], [8, 10, 'B'], [10, 12, 'C']] as const;

const concVsPar: Slide = {
  id: 'concurrency-vs-parallelism',
  title: 'Concurrency is not parallelism',
  subtitle: 'Overlapping in time versus running at the same instant.',
  minutes: 2.5,
  steps: [
    'Concurrency: operation A works, then waits.',
    'While A waits, B and C start: three operations in progress.',
    'One core runs them, switching between whichever can make progress.',
    'They overlap in time but never run at the same instant.',
    'Parallelism: three cores run three operations at the same instant.',
    'Concurrency is about managing many operations; parallelism is about simultaneous execution. Systems often use both.',
  ],
  notes: {
    explain: 'Concurrency means several operations are in progress over overlapping periods of time. Parallelism means several operations execute at the same instant, on different cores. Show the one-core picture first: three operations, one core, all making progress because each spends time waiting. Then three cores doing three things at once.',
    points: [
      'Concurrency: structure. Many tasks in flight; who runs when is a scheduling question.',
      'Parallelism: execution. Needs more than one core (or CPU) actually busy at the same time.',
      'A system can be concurrent without being parallel: one core, many overlapping operations.',
      'A system can be both: a web server handles thousands of concurrent requests and runs some of them in parallel on 8 cores.',
      'Waiting is what makes single-core concurrency work: while A waits for a database, the core can run B.',
      'Analogy: one barista taking orders while three coffees brew is concurrency. Three baristas making three coffees at once is parallelism.',
    ],
    example: 'Node.js runs your JavaScript on one thread yet serves thousands of concurrent connections: concurrency without parallel JavaScript execution.',
    clarify: 'Do not use the words interchangeably. "Async makes it parallel" is wrong: async I/O is about concurrency while waiting, not about using more cores.',
    time: '2.5 min: 70s concurrency, 40s parallelism, 40s the distinction.',
    transition: 'What does each look like in C#?',
  },
  render: () => {
    const items = [text({ x: 0, y: 0, cls: 'lane', html: 'Concurrency · one core', step: 1 })];
    CONC.forEach(([label, bars], r) => {
      const y = 40 + r * 44, step = r === 0 ? 1 : 2;
      items.push(text({ x: 0, y: y + 4, w: 140, html: `<b>Operation ${label}</b>`, step }));
      bars.forEach(([a, b, k], i) => items.push(bar(y, a, b, k, step, i * 150)));
    });
    items.push(text({ x: 0, y: 180, w: 140, html: '<b>Core 1</b>', step: 3 }));
    CORE.forEach(([a, b, l], i) => items.push(node({ x: X0 + a * U, y: 176, w: (b - a) * U - 6, h: 36, cls: 'band', html: `<b style="font-size:20px">${l}</b>`, step: 3, d: i * 120, cur: '4' })));
    items.push(
      edge({ from: [X0, 230], to: [X0 + 12 * U, 230], step: 1, label: 'time', ly: 16 }),
      text({ x: 1260, y: 90, w: 180, html: 'overlap in time, <b>one at a time</b>', step: 4 }),
      text({ x: 0, y: 280, cls: 'lane', html: 'Parallelism · three cores', step: 5 }),
    );
    ['A', 'B', 'C'].forEach((l, i) => {
      const y = 316 + i * 48;
      items.push(
        text({ x: 0, y: y + 4, w: 140, html: `<b>Core ${i + 1}</b>`, step: 5 }),
        node({ x: X0, y, w: 6 * U - 6, h: 38, cls: 'cur', html: `<b style="font-size:20px">Operation ${l}</b>`, step: 5, d: i * 100 }),
      );
    });
    items.push(text({ x: X0 + 6 * U + 20, y: 360, w: 520, html: 'three operations at <b>the same instant</b>', step: 5 }));
    return canvas(items) + support(
      { html: '<b>Concurrency</b>: progress over overlapping periods. <b>Parallelism</b>: execution at the same instant.', until: 6 },
      { html: 'Concurrent is not necessarily parallel. A server is usually both.', step: 6 },
    );
  },
};

const PARALLEL = `// CPU-bound: split work across cores
var hashes = new string[files.Length];
[[mark pf cur=2]]Parallel.For(0, files.Length, i =>
{
    hashes[i] = ComputeHash(files[i]);
});[[/mark]]`;

const CONCURRENT = `// I/O-bound: start both, then wait for both
[[mark st cur=4]]Task<User> user = api.GetUserAsync(id);
Task<Order[]> orders = db.GetOrdersAsync(id);[[/mark]]

[[mark wa cur=5-6]]await Task.WhenAll(user, orders);[[/mark]]`;

const parallelVsAsync: Slide = {
  id: 'parallel-vs-async-code',
  title: 'Two kinds of "at once" in C#',
  subtitle: 'Parallel CPU work versus independent asynchronous operations.',
  minutes: 1.5,
  steps: [
    'Parallel CPU work: hash many files.',
    'Parallel.For spreads iterations across cores: several cores busy at once.',
    'Independent I/O: load a user and their orders.',
    'Both calls start immediately; each returns an incomplete Task.',
    'Task.WhenAll waits for both, without blocking a thread during the wait.',
    'Total wait is about the slower call, not the sum of both.',
  ],
  notes: {
    explain: 'Same English phrase, two different mechanisms. Parallel.For is parallelism: CPU-heavy iterations run on several cores at the same time. Starting two async calls and awaiting Task.WhenAll is concurrency: two operations in flight, both mostly waiting on other systems, and no thread is needed while they wait.',
    points: [
      'Parallel.For and Parallel.ForEach are the Task Parallel Library\'s tools for data parallelism: the same CPU work over many items.',
      'They run on ThreadPool threads, with concurrency roughly bounded by the core count (not guaranteed), and only help when the work is CPU-bound.',
      'GetUserAsync and GetOrdersAsync start their I/O when called. Holding the Tasks and awaiting later lets them overlap.',
      'Task.WhenAll completes when every task completes; awaiting it does not block the thread.',
      'Concurrency here cuts total latency (max instead of sum) without any extra CPU.',
      'Live demo (60 s): time two awaits in sequence versus Task.WhenAll with Task.Delay(1000) stand-ins: about 2 s versus about 1 s.',
    ],
    example: 'A product page needs price, stock and reviews from three services. Awaiting them one by one takes 150 + 120 + 200 ms. Starting all three and awaiting Task.WhenAll takes about 200 ms.',
    clarify: 'Parallel.For around I/O calls is the wrong tool: it ties up threads that just wait. Task.WhenAll around CPU work does not add cores either.',
    time: '1.5 min: 40s Parallel.For, 50s Task.WhenAll and the timing.',
    transition: 'Both of these lean on one runtime facility: the ThreadPool.',
  },
  render: () => {
    const items = [
      code({ x: 0, y: 0, w: 700, h: 300, file: 'Hashing.cs', badge: 'parallelism', lang: 'csharp', src: PARALLEL, step: 1 }),
      code({ x: 740, y: 0, w: 700, h: 300, file: 'ProfileEndpoint.cs', badge: 'concurrency', lang: 'csharp', src: CONCURRENT, step: 3 }),
    ];
    [0, 1, 2].forEach((i) => items.push(node({ x: 0, y: 330 + i * 48, w: 640, h: 38, cls: 'cur', html: `<b style="font-size:20px">core ${i + 1}: hashing</b>`, step: 2, d: i * 120 })));
    items.push(
      node({ x: 740, y: 330, w: 420, h: 38, cls: 'dashed', html: '<span class="sub" style="font-size:18px">user: waiting on the API</span>', step: 4 }),
      node({ x: 740, y: 378, w: 620, h: 38, cls: 'dashed', html: '<span class="sub" style="font-size:18px">orders: waiting on the database</span>', step: 4, d: 150 }),
      text({ x: 740, y: 436, w: 700, html: 'No thread busy while both wait. Total ≈ <b>the slower call</b>.', step: 6 }),
      text({ x: 0, y: 486, w: 700, html: 'Several cores <b>busy</b> at once.', step: 2 }),
    );
    return canvas(items) + support('Parallelism needs cores. Concurrency while waiting needs no extra threads.');
  },
};

export const section: Section = {
  id: 'threads-and-concurrency', title: 'Processes, Threads, Concurrency and Parallelism', minutes: 6, slides: [processAndThreads, concVsPar, parallelVsAsync],
};
