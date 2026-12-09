import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, packet, canvas, support } = Diagram;

const CHAIN = [['1,000 users', 'same moment'], ['Load balancer', 'public entry'], ['Kestrel', 'accepts HTTP'], ['ASP.NET Core', 'runs endpoints']];
const REQS = ['Req 1', 'Req 2', 'Req 3', 'Req 4', '…', 'Req 1000'];
// [title, sub, waits on something else?]
const WORK: [string, string, boolean][] = [
  ['Database query', 'mostly waiting for the DB', true],
  ['External API call', 'mostly waiting on the network', true],
  ['File read', 'mostly waiting on the disk', true],
  ['Calculation', 'busy on the CPU', false],
];

const manyRequests: Slide = {
  id: 'many-requests',
  title: '1,000 users at the same moment',
  subtitle: 'A backend serves many requests at once, not one after another.',
  minutes: 2.5,
  steps: [
    '1,000 users press a button at about the same time.',
    'The requests pass the load balancer and Kestrel into ASP.NET Core.',
    'They are all in progress at once inside one application.',
    'Each request does work: a database query, an API call, a file read, a calculation.',
    'Most of that time is spent waiting for something else, not computing.',
    'CPU and memory are finite, and every request shares them.',
  ],
  notes: {
    explain: 'Pick up where Chapter 2 ended: requests reach the app. Now multiply by a thousand. The question for this chapter is how one process makes progress on many requests at once, when most of their time is spent waiting on databases and other services.',
    points: [
      'A backend never handles "a request". It handles many overlapping requests all the time.',
      'Typical request work: query a database, call another HTTP API, read a file or blob, compute something.',
      'Durations differ wildly. A cache read takes microseconds; a slow third-party API can take seconds.',
      'For most business APIs the dominant cost is waiting on I/O, not running C# code.',
      'The machine has a fixed number of CPU cores and a fixed amount of memory. How the app uses them while it waits decides how far it scales.',
      'Ask the room: "Your endpoint takes 200 ms. How much of that is your C# code running?" Usually a few milliseconds.',
    ],
    example: 'A flash sale: 1,000 shoppers load the product page in the same second. Each request reads the product from the database (about 20 ms) and the stock level from a stock service (about 150 ms). The CPU is idle most of that time.',
    clarify: 'Scalability is not speed. A fast request that blocks resources can scale worse than a slower one that does not.',
    time: '2.5 min: 40s the flow, 60s kinds of work, 50s waiting versus computing.',
    transition: 'Let us look at the most naive way to handle this, and why it hurts.',
  },
  render: () => {
    const items = [];
    CHAIN.forEach(([title, sub], i) => {
      items.push(node({ id: `c${i}`, x: i * 290, y: 150, w: 230, h: 100, title, sub, step: i === 0 ? 1 : 2, d: i * 200, cls: i === 3 ? 'violet' : '' }));
      if (i) items.push(edge({ id: `ce${i}`, from: `c${i - 1}.r`, to: `c${i}.l`, step: 2, d: i * 200 }), packet({ edge: `ce${i}`, step: 2, d: i * 200 }));
    });
    REQS.forEach((r, i) => {
      const y = 10 + i * 66, d = i * 120;
      items.push(
        node({ id: `r${i}`, x: 1220, y, w: 220, h: 52, cls: 'mono', title: r, step: 3, d }),
        edge({ id: `re${i}`, from: 'c3.r', via: [[1160, 200], [1160, y + 26]], to: `r${i}.l`, step: 3, d }),
      );
    });
    WORK.forEach(([title, sub, waits], i) => {
      items.push(node({ x: i * 290, y: 330, w: 270, h: 120, cls: 'left', title, sub, step: 4, d: i * 150, cur: waits ? '5' : null, dim: waits ? null : '5' }));
    });
    items.push(text({ x: 0, y: 470, w: 1160, html: 'Durations are illustrative: microseconds for a cache, <b>seconds</b> for a slow partner API.', step: 4 }));
    return canvas(items) + support(
      { html: 'Most request time is <b>waiting</b> for a database, a network or a disk.', until: 6 },
      { html: 'CPU cores and memory are finite. How the app waits decides how far it scales.', step: 6 },
    );
  },
};

const LANES = [1, 2, 3];

const blockingModel: Slide = {
  id: 'blocking-model',
  title: 'A simplified blocking model',
  subtitle: 'What if every waiting request held on to a thread?',
  minutes: 2.5,
  steps: [
    'Request 1 runs on thread 1, queries the database and waits.',
    'Request 2: thread 2, database, wait.',
    'Request 3: thread 3, database, wait.',
    'All three threads are blocked: allocated, but doing nothing.',
    'More requests arrive than there are free threads: they queue.',
    'Threads are finite. Each one costs memory and scheduling time.',
    'Can a request wait for a database response without keeping a thread occupied?',
  ],
  notes: {
    explain: 'This is a deliberately simplified model to show what blocking means. Each request takes a thread, calls the database synchronously, and the thread sits idle until the answer comes back. With enough requests, the threads run out and new requests wait in a queue even though the CPU is idle.',
    points: [
      'Blocked means the thread exists and holds its stack, but cannot run any other code until the call returns.',
      'A thread reserves stack memory (on the order of a megabyte) and the OS must schedule it. Thousands of mostly idle threads are expensive.',
      'The CPU is mostly idle in this picture. The bottleneck is threads, not processing power.',
      'This is how a classic thread-per-request server with blocking calls behaves under load.',
      'Ask the room: "CPU at 5 %, but requests are timing out. What is going on?" This slide is a common answer.',
    ],
    example: 'A team migrates an old service that calls the database synchronously. Load testing shows 5 % CPU, rising latency and a growing request queue. The threads are all waiting on the database.',
    clarify: 'ASP.NET Core does not reserve a thread per request: requests run on shared ThreadPool threads. But blocking code holds its thread for the whole wait, so a blocking app behaves exactly like this model. Async code is what releases the thread while waiting.',
    time: '2.5 min: 60s the three lanes, 40s queue and cost, 50s on the question.',
    transition: 'To answer that question we need clear words for processes, threads, concurrency and parallelism.',
  },
  render: () => {
    const items = [text({ x: 1180, y: 0, cls: 'pill', html: 'simplified model', step: 1 })];
    LANES.forEach((n) => {
      const y = 40 + (n - 1) * 96;
      items.push(
        node({ id: `q${n}`, x: 0, y, w: 180, h: 76, cls: 'mono', title: `Request ${n}`, step: n }),
        node({ id: `t${n}`, x: 240, y, w: 180, h: 76, title: `Thread ${n}`, step: n, cur: '4' }),
        node({ id: `d${n}`, x: 480, y, w: 200, h: 76, title: 'Database', step: n }),
        node({ x: 740, y, w: 700, h: 76, cls: 'dashed', html: '<span class="sub">blocked: waiting for the database, doing nothing else</span>', step: n, cur: '4' }),
        edge({ id: `a${n}`, from: `q${n}.r`, to: `t${n}.l`, step: n }),
        edge({ id: `b${n}`, from: `t${n}.r`, to: `d${n}.l`, step: n }),
        packet({ edge: `a${n}`, step: n }), packet({ edge: `b${n}`, step: n, d: 400 }),
      );
    });
    items.push(
      node({ x: 0, y: 330, w: 680, h: 70, cls: 'band dashed', title: 'Req 4 · Req 5 · Req 6 · …', sub: 'waiting for a free thread', step: 5 }),
      text({ x: 740, y: 344, w: 700, html: 'CPU mostly <b>idle</b>, yet requests queue.', step: 5 }),
      text({ x: 0, y: 440, w: 1440, cls: 'big mid accent', html: 'Can a request wait without keeping a thread occupied?', step: 7 }),
    );
    return canvas(items) + support(
      { html: 'A model of blocking code. Async code releases the thread while it waits; blocking code does not.', until: 6 },
      { html: 'Threads are finite: each costs stack memory and scheduling time.', step: 6 },
    );
  },
};

export const section: Section = {
  id: 'many-requests-problem', title: 'The Problem: Many Requests at Once', minutes: 5, slides: [manyRequests, blockingModel],
};
