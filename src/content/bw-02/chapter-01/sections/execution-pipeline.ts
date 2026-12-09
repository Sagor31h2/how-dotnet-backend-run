import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, cpu, edge, text, code, packet, canvas, support } = Diagram;

const doesCpuUnderstand: Slide = {
  id: 'cpu-and-csharp',
  title: 'Does the CPU understand C#?',
  subtitle: 'It does not, so something has to translate.',
  minutes: 1,
  steps: [
    'Two lines of C#.',
    'The CPU that has to run them.',
    'Try the direct route: source code towards the CPU.',
    'Blocked: the CPU runs native machine instructions only.',
    'So what sits between C# and the CPU?',
  ],
  notes: {
    explain: 'Set up the problem the next slides solve. Source text is for humans and compilers. A CPU executes machine instructions for its own architecture (x64, ARM64).',
    points: [
      'C# source is text. It is not a CPU instruction set.',
      'A CPU only runs native machine instructions.',
      'Something must translate between the two.',
    ],
    example: 'Same as a TypeScript file: the browser engine does not run .ts, it needs JavaScript. C# needs a translation step as well.',
    clarify: 'Do not say "C# is interpreted". It is compiled, but not directly to CPU instructions. That is the next slide.',
    time: '1 min.',
    transition: 'So how does C# actually get from a source file to the CPU? Follow one app through the whole pipeline.',
  },
  render: () => canvas([
    code({ id: 'src', x: 0, y: 60, w: 620, h: 156, file: 'Program.cs', lang: 'csharp', src: 'var total = 10 + 20;\nConsole.WriteLine(total);', step: 1 }),
    cpu({ id: 'cpu', x: 1100, y: 40, w: 240, h: 196, sub: 'native instructions', step: 2 }),
    edge({ id: 'try', from: 'src.r', to: [780, 138], step: 3 }),
    packet({ edge: 'try', step: 3 }),
    text({ x: 830, y: 138, center: true, cls: 'cross', html: '✕', step: 4, until: 5 }),
    edge({ from: [880, 138], to: 'cpu.l', cls: 'dashed', step: 4 }),
    node({ x: 790, y: 90, w: 100, h: 96, cls: 'ghost', title: '?', step: 5 }),
    text({ x: 560, y: 262, w: 640, cls: 'mid', html: 'The CPU runs <b>native machine instructions</b> only.', step: 4 }),
    text({ x: 220, y: 370, w: 1000, cls: 'big mid accent', html: 'What sits between C# and the CPU?', step: 5 }),
  ]) + support('Source code is for people and compilers. A CPU executes native instructions.'),
};

const journey: Slide = {
  id: 'journey-of-a-csharp-app',
  title: 'Journey of a C# app',
  subtitle: 'From source file to native instructions.',
  minutes: 3,
  steps: [
    'C# source: Program.cs and other .cs files.',
    'Roslyn, the C# compiler, takes the source in.',
    'Roslyn emits an assembly (a .dll or .exe).',
    'Zoom into the assembly: IL, metadata and a manifest.',
    'At run time the CLR loads the assembly.',
    'The JIT compiles a method from IL to native code.',
    'Native instructions reach the CPU.',
  ],
  notes: {
    explain: 'This is the core diagram of the chapter. Walk left to right, one node per press. Draw the line between build time (left, once, on a dev machine or CI) and run time (right, on the server, every start).',
    points: [
      'Roslyn compiles C# to IL, not to CPU-specific code.',
      'An assembly holds IL, metadata and a manifest. It is portable across CPU architectures.',
      'The CLR loads assemblies and manages execution.',
      'The JIT compiles IL methods to native code for the machine they run on.',
      'Only native instructions reach the CPU. The CPU never executes IL.',
      'The CLR does not interpret IL line by line. The JIT compiles each method to native code on its first call (framework libraries ship precompiled with ReadyToRun, so mostly your own code is JIT-compiled at startup). Tiered compilation: quick code first, then hot methods are re-JIT-compiled with more optimization.',
      'An assembly is a PE (Portable Executable) file, even a .dll on Linux. The same IL .dll runs on Linux, macOS and Windows given a runtime, unless it is RID-specific (for example it carries a native library for one OS).',
      'Assembly zoom, after dotnet publish: the .dll sits in a folder beside MyApp.Api.deps.json (dependency graph), MyApp.Api.runtimeconfig.json (which runtime and version to use), the package DLLs and the apphost executable. The runtime reads those files to find what to load.',
      'Analogy: IL is a shipping container. Packed once, standardized, and only turned into local transport when it reaches the destination port (the JIT).',
      'Ask the room: "If one .dll runs on Windows ARM64 and Linux x64, where does the difference get resolved?" (In the JIT, on each machine.)',
    ],
    example: 'CI builds MyApp.Api.dll once. The same file is then copied into an x64 container and an ARM64 container; each JIT produces its own native code.',
    clarify: 'Two options change the picture, mention briefly: ReadyToRun ships precompiled native code alongside the IL (the JIT is still available as fallback and for tiering). Native AOT compiles the whole app to native code ahead of time: no JIT at run time, with trade-offs such as limits on reflection.',
    time: '3 min: 1 min for build time, 1 min zoom and CLR, 1 min JIT and CPU.',
    transition: 'We keep saying IL. Let us look at what IL actually looks like.',
  },
  render: () => {
    const W = 180, P = 252, Y = 110, H = 150;
    const nodes = [
      ['C# source', 'Program.cs', 1, '01'], ['Roslyn', 'C# compiler', 2, '02'], ['Assembly', '.dll / .exe', 3, '03'],
      ['CLR', 'CoreCLR runtime', 5, '04'], ['JIT', 'IL → native', 6, '05'], ['CPU', 'native instructions', 7, '06'],
    ];
    const items = [];
    nodes.forEach(([title, sub, step, tag], i) => {
      const o = { id: `s${i}`, x: i * P, y: Y, w: W, h: H, tag, title, sub, step, cur: i === 2 ? '3-4' : String(step) };
      items.push(i === 5 ? cpu({ ...o, title: undefined, tag: undefined, cls: '' }) : node(o));
      if (i > 0) {
        items.push(edge({ id: `e${i}`, from: `s${i - 1}.r`, to: `s${i}.l`, step, cls: 'cur' }), packet({ edge: `e${i}`, step }));
      }
    });
    items.push(
      text({ x: 0, y: 14, w: 684, cls: 'lane', html: 'Build time · once, on a dev machine or CI', step: 1 }),
      edge({ from: [0, 56], to: [684, 56], head: false, step: 1 }),
      text({ x: 756, y: 14, w: 684, cls: 'lane', html: 'Run time · every start, on the server', step: 5 }),
      edge({ from: [756, 56], to: [1440, 56], head: false, step: 5 }),
      edge({ from: [720, 0], to: [720, 330], head: false, cls: 'dashed', step: 5 }),
      edge({ from: 's2.b', to: [594, 330], step: 4, cls: 'accent' }),
      node({
        x: 354, y: 330, w: 480, h: 176, cls: 'panel', step: 4,
        html: '<b>MyApp.Api.dll</b><div class="row"><code>IL</code>method bodies</div><div class="row"><code>Metadata</code>types, members, references</div><div class="row"><code>Manifest</code>identity and dependencies</div>',
      }),
      edge({ from: 's4.b', to: [1098, 330], step: 6, cls: 'accent' }),
      node({
        x: 960, y: 330, w: 480, h: 176, cls: 'panel', step: 6,
        html: '<b>JIT, per method</b><div class="row"><code>in</code>IL of one method</div><div class="row"><code>out</code>native code for this CPU</div><div class="row"><code>then</code>cached; hot ones re-optimized</div>',
      }),
    );
    return canvas(items) + support(
      { html: 'Compile once at build time. The JIT runs on the machine that runs the app.', until: 6 },
      { html: 'IL is not interpreted line by line: the JIT compiles each method on its first call.', step: 6 },
    );
  },
};

const il = (n: number) => `[[mark i${n} cur=${n + 2}]]`;
const whatIsIl: Slide = {
  id: 'what-is-il',
  title: 'What is IL?',
  subtitle: 'The CPU-independent step between C# and machine code.',
  minutes: 1.5,
  steps: [
    'A small C# method.',
    'Roslyn compiles it to IL (simplified here).',
    'ldarg.0 pushes argument a onto the evaluation stack.',
    'ldarg.1 pushes argument b.',
    'add pops two values and pushes their sum.',
    'ret returns the value on top of the stack.',
    'IL is stack-based and CPU-independent. It is not machine code.',
  ],
  notes: {
    explain: 'IL (Intermediate Language) is what a .NET assembly stores. It is a stack-based instruction set: operations take values from an evaluation stack and push results back. Step through the four instructions with the stack on the right.',
    points: [
      'The IL shown is simplified; real listings carry more detail.',
      'The method is static, so argument 0 is a. For an instance method, argument 0 is "this" and the parameters start at 1.',
      'IL is stack-based and CPU-independent.',
      'IL is not machine code. The JIT turns it into native code.',
      'Read one real instruction aloud if asked: callvirt means call a virtual method. The instruction set is stack-based and processor-agnostic, and that is the whole portability story.',
      'Demo (about 60 s): build the project, open bin/Debug/net10.0/MyApp.Api.dll in ILSpy, show the IL view, then close it.',
    ],
    example: 'Open an assembly in a decompiler such as ILSpy and you will see this form. Same IL runs on x64 and ARM64.',
    clarify: 'The evaluation stack is an abstract model, not the CPU stack. The JIT is free to keep values in registers. IL is not "half-compiled C#" and the CPU never reads it: it is a complete instruction set for a virtual machine.',
    time: '1.5 min: 20s C# and IL, 15s per instruction, 10s summary.',
    transition: 'IL still needs something to run it. That something is the CLR. What does it do besides JIT compiling?',
  },
  render: () => {
    const csharp = 'static int Add(int a, int b)\n{\n    return a + b;\n}';
    const ilSrc = `.method static int32 Add(int32 a, int32 b)\n{\n    ${il(1)}ldarg.0[[/mark]]\n    ${il(2)}ldarg.1[[/mark]]\n    ${il(3)}add[[/mark]]\n    ${il(4)}ret[[/mark]]\n}`;
    const caps = ['Roslyn compiles C# into IL: instructions for a stack machine', 'ldarg.0: push argument a', 'ldarg.1: push argument b', 'add: pop two values, push their sum', 'ret: return the value on top of the stack']
      .map((c, i) => `<p data-cur="${i + 2}">${c}</p>`).join('');
    return canvas([
      code({ id: 'cs', x: 0, y: 20, w: 440, h: 208, file: 'Calc.cs', lang: 'csharp', src: csharp, step: 1, dim: '3-7' }),
      edge({ from: [440, 124], to: [520, 124], step: 2, label: 'Roslyn', ly: -26 }),
      code({ id: 'il', x: 520, y: 20, w: 670, h: 326, file: 'Calc.dll', badge: 'simplified IL', lang: 'il', src: ilSrc, step: 2 }),
      text({ x: 1230, y: 20, cls: 'lane', html: 'Evaluation stack', step: 3, until: 7 }),
      node({ x: 1230, y: 60, w: 210, h: 276, cls: 'stackframe', step: 3, until: 7 }),
      node({ x: 1250, y: 264, w: 170, h: 54, cls: 'slot', title: 'a', cur: '3-4' }),
      node({ x: 1250, y: 200, w: 170, h: 54, cls: 'slot', title: 'b', cur: '4' }),
      node({ x: 1250, y: 264, w: 170, h: 54, cls: 'slot', title: 'a + b', cur: '5-6' }),
      text({ x: 1230, y: 350, w: 210, cls: 'when accent', html: 'return a + b', cur: 6 }),
      text({ x: 520, y: 366, w: 920, cls: 'caps stack', html: caps, step: 2, until: 7 }),
      text({ x: 520, y: 366, cls: 'pill accent', html: 'stack-based', step: 7 }),
      text({ x: 720, y: 366, cls: 'pill accent', html: 'CPU-independent', step: 7 }),
      text({ x: 970, y: 366, cls: 'pill', html: 'not machine code', step: 7 }),
    ]) + support('An assembly stores IL, not machine code.');
  },
};

const clrBoxes = [
  ['Memory management', 'allocates on the managed heap'], ['Garbage collection', 'reclaims unreachable objects'], ['Exception handling', 'structured error handling'],
  ['Type safety', 'type checks, runtime services'], ['Thread management', 'managed threads, thread pool'], ['JIT compilation', 'compiles IL to native code'],
];

const whatClrDoes: Slide = {
  id: 'what-clr-does',
  title: 'What does the CLR do?',
  subtitle: 'The runtime manages your code while it runs.',
  minutes: 2,
  steps: [
    'The CLR sits at the centre.',
    'Memory management, garbage collection, exception handling.',
    'Type safety and runtime services, thread management, JIT compilation.',
    'Garbage collection, walked through: an object is created and referenced.',
    'The reference is removed.',
    'The object is unreachable, so it is eligible for GC.',
    'A later GC reclaims the memory. Not immediately.',
    'GC manages managed memory only: files, sockets and connections need IDisposable.',
  ],
  notes: {
    explain: 'The CLR is more than a JIT. Show the six responsibilities, then zoom into one that matters daily for backend engineers: the garbage collector.',
    points: [
      'Responsibilities: memory management, garbage collection, exception handling, type safety and runtime services, thread management, JIT compilation.',
      'An object lives on the managed heap while something still references it.',
      'Once unreachable it becomes eligible for collection; memory is reclaimed at a later GC, not at the moment the reference disappears.',
      'You do not manually free ordinary managed objects.',
      'The GC only manages managed memory. Files, sockets and database connections are unmanaged resources: use IDisposable and using.',
      'The GC is generational: gen 0 (new objects, collected often and cheaply), gen 1, gen 2, plus the large object heap for big objects. It compacts the heap by moving survivors together; the large object heap is swept, not compacted, by default.',
      'The loader resolves assembly references and lays out types in memory. Do not say the CLR verifies IL: CoreCLR skips IL verification by default.',
      'The JIT row is not an interpreter: the CLR does not interpret IL line by line, it compiles each method to native code on its first call.',
    ],
    example: 'A request handler creates an Order per request. When the request ends nothing references it; the GC reclaims it later. A forgotten, undisposed database connection however stays open until you dispose it.',
    clarify: 'Do not promise "the object is freed here". GC timing is up to the runtime; code must not depend on it.',
    time: '2 min: 1 min responsibilities, 1 min GC lifecycle and the IDisposable caveat.',
    transition: 'We have seen compile and manage. What exactly happens, in order, when the app starts?',
  },
  render: () => {
    const items = [node({ id: 'clr', x: 580, y: 188, w: 280, h: 120, cls: 'hub violet', title: 'CLR', sub: 'Common Language Runtime', step: 1, until: 4 })];
    clrBoxes.forEach(([title, sub], i) => {
      const left = i < 3, row = i % 3, y = 20 + row * 186, cy = y + 42, step = left ? 2 : 3, d = row * 140;
      items.push(
        node({ id: `r${i}`, x: left ? 60 : 1000, y, w: 380, h: 84, cls: 'left', title, sub, step, until: 4, d }),
        edge({ from: left ? 'clr.l' : 'clr.r', via: [[left ? 510 : 930, 248], [left ? 510 : 930, cy]], to: [left ? 440 : 1000, cy], step, until: 4, d }),
      );
    });
    items.push(
      code({ id: 'gc', x: 0, y: 10, w: 560, h: 156, file: 'Handler.cs', lang: 'csharp', src: 'var order = new Order();\n[[mark rm step=5]]order = null;[[/mark]]', step: 4 }),
      node({ id: 'stk', x: 0, y: 200, w: 300, h: 130, cls: 'region', sub: 'stack', step: 4 }),
      node({ id: 'ref', x: 30, y: 262, w: 240, h: 52, cls: 'mono', title: 'order', step: 4, until: 5 }),
      node({ x: 30, y: 262, w: 240, h: 52, cls: 'mono dashed', title: 'order = null', step: 5 }),
      node({ id: 'heap', x: 520, y: 180, w: 920, h: 330, cls: 'region', sub: 'managed heap', step: 4 }),
      node({ x: 880, y: 250, w: 190, h: 76, cls: 'mono', dim: '4-8', step: 4, title: 'Customer' }),
      node({ x: 1160, y: 250, w: 220, h: 76, cls: 'mono', dim: '4-8', step: 4, title: 'List<Item>' }),
      node({ x: 740, y: 390, w: 190, h: 76, cls: 'mono', dim: '4-8', step: 4, title: 'byte[]' }),
      node({ x: 1010, y: 390, w: 190, h: 76, cls: 'mono', dim: '4-8', step: 4, title: 'Invoice' }),
      node({ id: 'obj', x: 600, y: 250, w: 200, h: 76, cls: 'mono', cur: '4-5', title: 'Order', step: 4, until: 6 }),
      node({ x: 600, y: 250, w: 200, h: 76, cls: 'mono ghost', title: 'Order', step: 6, until: 7 }),
      node({ x: 600, y: 250, w: 200, h: 76, cls: 'mono ghost', step: 7, html: '<b style="font-size:20px;font-weight:500">reclaimed</b>' }),
      edge({ id: 'ptr', from: 'ref.r', to: 'obj.l', step: 4, until: 5, cls: 'accent' }),
      packet({ edge: 'ptr', step: 4 }),
      text({ x: 590, y: 340, w: 380, html: 'unreachable: <b>eligible for GC</b>', step: 6, until: 7 }),
      text({ x: 590, y: 340, w: 520, html: 'reclaimed by a <b>later</b> GC, not immediately', step: 7 }),
      node({ x: 0, y: 372, w: 480, h: 132, cls: 'notice', step: 8, html: '<b>Managed memory only</b><span class="sub">Files, sockets, DB connections: dispose them with IDisposable / using.</span>' }),
    );
    return canvas(items) + support('You do not free ordinary managed objects by hand. The runtime does.');
  },
};

const methods = [
  ['Main()', 8, 'compiled at startup'],
  ['RegisterServices()', 8, 'compiled at startup'],
  ['HandleRequest()', 9, 'first request: JIT cost'],
  ['GenerateReport()', null, ''],
];

const whenAppRuns: Slide = {
  id: 'when-app-runs',
  title: 'What happens when the app runs?',
  subtitle: 'Methods are compiled on demand, not all at startup.',
  minutes: 1.5,
  steps: [
    'The developer runs the app.',
    'The host (dotnet or the apphost) starts the runtime.',
    'The assembly is loaded.',
    'The entry point runs: Main or top-level statements.',
    'Methods are JIT-compiled as they are needed.',
    'The CPU executes native code.',
    'The runtime does not compile every method before the app starts.',
    'Startup methods are compiled on their first call.',
    'The first request compiles HandleRequest: slower once.',
    'The next request reuses the native code.',
  ],
  notes: {
    explain: 'First the sequence, then the surprising part: nothing is compiled up front. Each method is JIT-compiled when it is first called, and the native code is reused afterwards.',
    points: [
      'Host: dotnet (or an apphost executable) starts the runtime.',
      'The runtime loads the assembly and runs the entry point.',
      'The runtime does not need to compile every method before the app starts.',
      'First call of a method pays the JIT cost; later calls reuse native code.',
      'Tiered compilation: a fast first compile, then hot methods are recompiled with more optimization.',
      'A method that is never called is never compiled.',
      'Native code is cached in memory for the life of the process. It is never written back into the .dll, so every start pays the JIT cost again (ReadyToRun and Native AOT reduce it).',
    ],
    example: 'The very first request after a deploy is slower than the hundredth: that is JIT work. A rarely used report endpoint costs nothing until someone calls it.',
    clarify: 'Startup performance is not steady-state performance. ReadyToRun and Native AOT reduce startup cost by shipping precompiled code.',
    time: '1.5 min: 40s the sequence, 50s lazy compilation.',
    transition: 'The runtime runs our code, but our code also uses other people\'s code. How does a project pull in packages?',
  },
  render: () => {
    const seq = [['Run app', 'dotnet run'], ['Start runtime', 'dotnet / apphost'], ['Load assembly', 'MyApp.Api.dll'], ['Entry point', 'Main / top-level'], ['JIT as needed', 'on first call'], ['CPU executes', 'native code']];
    const items = [];
    seq.forEach(([title, sub], i) => {
      items.push(node({ id: `q${i}`, x: i * 248, y: 0, w: 200, h: 120, cls: 'sm', tag: String(i + 1).padStart(2, '0'), title, sub, step: i + 1, cur: String(i + 1) }));
      if (i) items.push(edge({ id: `f${i}`, from: `q${i - 1}.r`, to: `q${i}.l`, step: i + 1, cls: 'cur' }), packet({ edge: `f${i}`, step: i + 1 }));
    });
    items.push(text({ x: 0, y: 166, w: 1440, cls: 'big mid', html: 'The runtime does not compile every method before the app starts.', step: 7 }));
    methods.forEach(([name, at, nat], i) => {
      const x = i * 373, reuse = i === 2;
      const st = at
        ? `<span data-until="${at}">IL only</span><span class="nat" data-step="${at}"${reuse ? ' data-until="10"' : ''}>${nat}</span>${reuse ? '<span class="nat" data-step="10">next request: reuses native code</span>' : ''}`
        : '<span>IL only: never called, never compiled</span>';
      items.push(node({ x, y: 270, w: 320, h: 110, cls: 'method', step: 7, cur: i === 3 ? null : reuse ? '9-10' : '8', html: `<b style="font-family:var(--mono);font-weight:500;font-size:24px">${name}</b><div class="st">${st}</div>` }));
    });
    items.push(
      text({ x: 0, y: 410, w: 1440, html: '<b>Tiered compilation:</b> a fast first compile, then hot methods are recompiled with more optimization.', step: 10 }),
    );
    return canvas(items) + support({ html: '<b>Startup performance</b> is not <b>steady-state performance</b>.', step: 10 });
  },
};

export const section: Section = {
  id: 'execution-pipeline', title: 'How C# Executes', minutes: 9, slides: [doesCpuUnderstand, journey, whatIsIl, whatClrDoes, whenAppRuns],
};
