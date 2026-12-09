import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const threadPool: Slide = {
  id: 'threadpool',
  title: 'The .NET ThreadPool',
  subtitle: 'A few reusable threads run many small pieces of work.',
  minutes: 2,
  steps: [
    'Work items wait in a queue.',
    'The ThreadPool takes items from the queue.',
    'A small set of worker threads, already created, runs them.',
    'Items flow: take one, run it, finish, take the next.',
    'A finished worker picks up the next item: no new thread is created.',
    'When work keeps piling up, the pool adds workers gradually, and retires idle ones later.',
    'Task.Run, timers, async continuations and ASP.NET Core requests all use it.',
  ],
  notes: {
    explain: 'Creating an OS thread for every small job is slow and memory-hungry. So .NET keeps a pool of worker threads and a queue of work. Each worker loops: take an item, run it, take the next. The pool decides how many workers to keep, adding more when work backs up and letting idle ones go.',
    points: [
      'Creating and destroying OS threads is expensive; reusing them is cheap.',
      'Work items are short pieces of code: a Task.Run lambda, a timer callback, the continuation after an await.',
      'The pool creates threads on demand up to a minimum; beyond that it adds threads gradually, tuned for throughput.',
      'Because growth is gradual, code that blocks pool threads can make work queue up faster than the pool grows: starvation.',
      'ASP.NET Core runs your request-handling code on ThreadPool threads; there is no dedicated thread per request.',
      'Live demo (30 s): print Environment.CurrentManagedThreadId inside several Task.Run calls; the same few IDs repeat.',
    ],
    example: 'In dotnet-counters, the System.Runtime counters show ThreadPool thread count and queue length. Under healthy load the queue stays near zero.',
    clarify: 'The pool is not unlimited and does not grow instantly. Do not rely on "it will just add threads" to cover blocking code.',
    time: '2 min: 40s queue and workers, 40s reuse and growth, 40s who uses it.',
    transition: 'We keep saying Task. Is a Task a thread?',
  },
  render: () => {
    const items = [node({ x: 0, y: 40, w: 300, h: 440, cls: 'region', sub: 'work queue', step: 1 })];
    [0, 1, 2, 3, 4, 5].forEach((i) => items.push(node({ x: 20, y: 90 + i * 62, w: 260, h: 50, cls: 'mono', title: `work item ${i + 1}`, step: 1, until: i < 3 ? 5 : null, d: i * 80 })));
    items.push(
      node({ id: 'pool', x: 400, y: 180, w: 280, h: 140, cls: 'hub violet', title: 'ThreadPool', step: 2, cur: '2,6' }),
      edge({ id: 'in', from: [300, 250], to: 'pool.l', step: 2 }),
      packet({ edge: 'in', step: 4 }), packet({ edge: 'in', step: 4, d: 300 }), packet({ edge: 'in', step: 4, d: 600 }),
    );
    [0, 1, 2].forEach((i) => {
      const y = 20 + i * 130;
      items.push(
        node({ id: `w${i}`, x: 860, y, w: 300, h: 100, title: `Worker ${i + 1}`, sub: i === 0 ? 'running item 4' : 'reused', step: 3, d: i * 150, cur: '4-5' }),
        edge({ id: `p${i}`, from: 'pool.r', via: [[770, 250], [770, y + 50]], to: `w${i}.l`, step: 3, d: i * 150 }),
        packet({ edge: `p${i}`, step: 4, d: 300 + i * 300 }),
      );
    });
    items.push(
      node({ id: 'w3', x: 860, y: 410, w: 300, h: 90, cls: 'dashed', title: 'Worker 4', sub: 'added when busy', step: 6 }),
      edge({ from: 'pool.r', via: [[770, 250], [770, 455]], to: 'w3.l', step: 6, cls: 'dashed' }),
      text({ x: 1200, y: 60, w: 240, html: 'take · run · <b>repeat</b>', step: 5 }),
      text({ x: 340, y: 370, w: 400, html: 'Used by <b>Task.Run</b>, timers, <b>await continuations</b>, ASP.NET Core requests.', step: 7 }),
    );
    return canvas(items) + support(
      { html: 'Reuse a few threads instead of creating one per piece of work.', until: 7 },
      { html: 'ASP.NET Core runs request code on ThreadPool threads: no thread per request.', step: 7 },
    );
  },
};

const DEMO = `static int Tid() => Environment.CurrentManagedThreadId;

[[mark b cur=2]]Console.WriteLine($"before await: thread {Tid()}");[[/mark]]
[[mark t cur=3]]Task delay = Task.Delay(1000);[[/mark]]
[[mark a cur=4]]await delay;[[/mark]]
[[mark r cur=5]]Console.WriteLine($"after await:  thread {Tid()}");[[/mark]]`;
const OUT = '$ dotnet run\nbefore await: thread 1\nafter await:  thread 7';
const TASKS = '<b>A Task is a promise of completion</b><div class="row"><code>status</code>running, completed, faulted, canceled</div><div class="row"><code>result</code>the value, when there is one</div><div class="row"><code>thread?</code>only if the work needs one</div>';

const taskNotThread: Slide = {
  id: 'task-is-not-thread',
  title: 'A Task is not a thread',
  subtitle: 'A Task represents an operation and its completion. Nothing more.',
  minutes: 1.5,
  steps: [
    'A tiny console demo.',
    'Before the await: running on thread 1.',
    'Task.Delay returns a Task right away. No thread sleeps for that second.',
    'await: the method pauses; it does not hold a thread while it waits.',
    'After the delay, the rest of the method runs, here on pool thread 7.',
    'A Task tracks status and result. It uses a thread only when its work needs one.',
  ],
  notes: {
    explain: 'Live demo. Print the thread ID, await Task.Delay, print it again. The delay is a Task, but no thread is parked for that second. After the await, the rest of the method runs on a ThreadPool thread, often a different one from before. A Task is an object that represents an operation: will it finish, did it fail, what is the result.',
    points: [
      'Task.Delay completes after a time; unlike Thread.Sleep, nothing blocks a thread while it waits.',
      'await does not create a thread. If the task is incomplete, the method returns to its caller and the rest becomes a continuation.',
      'A console app has no SynchronizationContext, so the continuation runs on a ThreadPool thread. Thread IDs in the output are examples and vary per run. In a console app the generated Main still waits for the whole task, so thread 1 is not free for other work here; in a web server the freed thread would serve other requests.',
      'Some tasks do need a thread: Task.Run queues a delegate to a ThreadPool thread.',
      'An I/O task (a network or database call) is not bound to a thread for most of the operation; the OS signals completion.',
      'Live demo (60 s): dotnet new console, paste the code, run it twice; point at the changed thread ID.',
    ],
    example: 'await httpClient.GetStringAsync(url): during the network round trip no thread is reading the socket in a loop. When the response arrives, a pool thread runs the continuation.',
    clarify: 'Task is not Thread, and async is not "background thread". In a UI app the continuation returns to the UI thread; in ASP.NET Core and console apps it runs on any pool thread.',
    time: '1.5 min: 60s the demo, 30s what a Task is.',
    transition: 'Then when do we deliberately put work on a thread? That is Task.Run.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 820, h: 300, file: 'Program.cs', badge: 'demo', lang: 'csharp', src: DEMO, step: 1 }),
    code({ x: 0, y: 330, w: 820, h: 170, file: 'terminal', badge: 'ids vary', lang: 'term', cls: 'term', src: OUT, step: 5 }),
    node({ x: 880, y: 0, w: 560, h: 76, cls: 'band', title: 'Thread 1', sub: 'runs, then free at await', step: 2, cur: '2,4' }),
    node({ x: 880, y: 92, w: 560, h: 76, cls: 'band dashed', title: 'Task.Delay', sub: 'pending · no thread waiting', step: 3, cur: '3-4' }),
    node({ x: 880, y: 184, w: 560, h: 76, cls: 'band', title: 'Thread 7', sub: 'runs the continuation', step: 5, cur: '5' }),
    node({ x: 880, y: 290, w: 560, h: 210, cls: 'panel', step: 6, html: TASKS }),
  ]) + support('A Task represents work and its result. Whether a thread runs it depends on the work.'),
};

const RUN = `[[mark tr cur=2]]Task task = Task.Run(() =>
{
    Console.WriteLine("Running on a ThreadPool thread");
});[[/mark]]

[[mark aw cur=4]]await task;[[/mark]]`;
const GOOD = '<b>Good fit</b><div class="row"><code>CPU</code>heavy work you want off the current thread</div><div class="row"><code>UI app</code>keep the UI thread responsive</div><div class="row"><code>worker</code>parallel CPU jobs in a background service</div>';
const BAD = '<b>Not a fit</b><div class="row"><code>I/O</code>DB and HTTP already have async APIs</div><div class="row"><code>wrap</code>Task.Run(() => db.Query()) still blocks</div><div class="row"><code>ASP.NET</code>request code is already on the pool</div>';

const taskRun: Slide = {
  id: 'task-run',
  title: 'Task.Run: when and when not',
  subtitle: 'Queue CPU work to the ThreadPool, not I/O.',
  minutes: 1.5,
  steps: [
    'Task.Run with a small lambda.',
    'Task.Run queues the lambda to the ThreadPool.',
    'It returns a Task immediately; a worker runs the lambda soon after.',
    'await task resumes the method when the lambda has finished.',
    'Good fit: CPU-bound work you want off the current thread.',
    'Not a fit: wrapping database or HTTP calls, or awaiting Task.Run inside ASP.NET Core request code.',
  ],
  notes: {
    explain: 'Task.Run takes a delegate, queues it to the ThreadPool and gives back a Task. That is all it does. It is the right tool to move CPU-heavy work off a thread you care about, for example the UI thread in a desktop app. It is the wrong tool for I/O, which already has real async APIs.',
    points: [
      'Task.Run(() => ...) means "run this delegate on a ThreadPool thread and give me a Task for it".',
      'Use it for CPU-bound work: calculations, image processing, compression.',
      'Microsoft guidance: for I/O-bound work use async/await without Task.Run.',
      'ASP.NET Core best practices: do not call Task.Run and immediately await it. Request code already runs on pool threads, so it only adds scheduling.',
      'Wrapping a synchronous database call in Task.Run moves the blocking to another pool thread; it does not make the I/O asynchronous.',
      'Live demo (30 s): Task.Run printing the thread ID, then await it.',
    ],
    example: 'A desktop app resizes 200 photos: await Task.Run(() => ResizeAll(photos)) keeps the window responsive. The same code inside an API endpoint gains nothing: the request still waits, and one pool thread is busy either way.',
    clarify: 'Task.Run does not make code "async" in the scalability sense. It borrows a different thread.',
    time: '1.5 min: 40s mechanics, 50s good and bad fits.',
    transition: 'Now the centre of the chapter: what actually happens when you write async and await.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 800, h: 300, file: 'Program.cs', lang: 'csharp', src: RUN, step: 1 }),
    node({ id: 'c', x: 0, y: 360, w: 220, h: 90, title: 'Caller', sub: 'gets a Task', step: 2, cur: '3' }),
    node({ id: 'q', x: 290, y: 360, w: 220, h: 90, cls: 'violet', title: 'Pool queue', step: 2 }),
    node({ id: 'w', x: 580, y: 360, w: 220, h: 90, title: 'Worker', sub: 'runs lambda', step: 3, cur: '3' }),
    edge({ id: 'e1', from: 'c.r', to: 'q.l', step: 2 }), packet({ edge: 'e1', step: 2 }),
    edge({ id: 'e2', from: 'q.r', to: 'w.l', step: 3 }), packet({ edge: 'e2', step: 3 }),
    node({ x: 860, y: 0, w: 580, h: 240, cls: 'panel', step: 5, cur: '5', html: GOOD }),
    node({ x: 860, y: 264, w: 580, h: 240, cls: 'panel', step: 6, cur: '6', html: BAD }),
  ]) + support(
    { html: '<b>Task.Run</b> = run this delegate on a ThreadPool thread.', until: 6 },
    { html: 'Use it for CPU-bound work. Do not wrap I/O in it.', step: 6 },
  ),
};

export const section: Section = {
  id: 'dotnet-threadpool', title: 'The .NET ThreadPool', minutes: 5, slides: [threadPool, taskNotThread, taskRun],
};
