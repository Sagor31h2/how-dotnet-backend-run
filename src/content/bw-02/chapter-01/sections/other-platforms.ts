import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, button, packet, canvas, support } = Diagram;

// [label, step, nodes: [title, sub, isExecutionEngine][], caption]
const LANES: [string, number, [string, string, number][], string][] = [
  ['.NET / C#', 1, [['C# source', '.cs', 0], ['Roslyn', 'compiler', 0], ['IL assembly', '.dll', 0], ['CLR + JIT', 'at run time', 1], ['Native code', 'x64 / ARM64', 0]], 'IL at build time; JIT compiles it at run time'],
  ['Node.js', 2, [['JS source', '.js', 0], ['V8 parser', 'source to AST', 0], ['Ignition', 'bytecode', 1], ['TurboFan', 'optimizing JIT', 1], ['Machine code', 'hot code', 0]], 'Ships source; V8 compiles it at run time'],
  ['CPython', 3, [['.py source', '.py', 0], ['Bytecode', '.pyc', 0], ['Python VM', 'interpreter loop', 1]], 'Bytecode at import or run time, then interpreted (3.13+: experimental JIT, off by default)'],
];

const threePipelines: Slide = {
  id: 'three-pipelines',
  title: 'How Node.js and Python execute',
  subtitle: 'Three languages, three execution pipelines.',
  minutes: 2.5,
  steps: [
    '.NET: C# compiled to IL ahead of time, then CLR + JIT.',
    'Node.js: V8 parses source, Ignition interprets bytecode, TurboFan optimizes hot code.',
    'CPython: source compiled to bytecode, run by the Python VM.',
    'Highlight the execution engine in each pipeline.',
    'The key difference: when code is compiled.',
    'All three end on an OS and a CPU.',
  ],
  notes: {
    explain: 'Three pipelines run independently, then compare. The goal is not to rank them but to show that "compiled vs interpreted" is a spectrum and .NET sits in a specific place on it.',
    points: [
      '.NET compiles ahead to IL at build time; the JIT produces native code at run time.',
      'Node.js ships source. V8 parses it, Ignition runs bytecode, TurboFan compiles hot code to machine code. V8 also has Sparkplug and Maglev tiers in between.',
      'CPython compiles source to bytecode (cached as .pyc) at import or run time and interprets it in the VM. CPython 3.13+ has an experimental JIT, off by default.',
      'Other implementations differ: PyPy has a JIT, for example.',
      'Everything ends as instructions on a CPU, running on an OS.',
      'Node.js: libuv provides the event loop and asynchronous I/O. JavaScript itself runs on one thread; libuv\'s thread pool (default size 4) handles work such as fs, dns and crypto.',
      'Python: there is no separate build step. CPython compiles to bytecode on import. C extension modules such as numpy are native code, so heavy numeric work does not run in the bytecode loop.',
      'Which of these ships source code to production? Node.js and Python ship source; .NET ships compiled assemblies.',
      'Analogy: three kitchens, one output, a hot meal. One preps everything in advance, one cooks à la carte on order, one follows the recipe step by step at the table.',
    ],
    example: 'A cold start in Node.js includes parsing source; a cold start in .NET includes loading assemblies and JIT-compiling; a Python start imports and compiles modules to bytecode.',
    clarify: 'IL, JavaScript engine bytecode and Python bytecode are three different things. Not interchangeable, not directly executed by the CPU. Node.js does not produce a .dll or any build artifact in the .NET sense: compilation happens per function at run time and is cached in memory.',
    time: '2.5 min: 40s per pipeline, 30s comparison.',
    transition: 'Platforms differ in when code is translated, not whether. Same pipelines in theory. What does the same backend look like in each language?',
  },
  render: () => {
    const items = [];
    LANES.forEach(([label, step, nodes, caption], n) => {
      const y = n * 170;
      items.push(text({ x: 0, y: y + 28, w: 190, html: `<b style="font-size:26px">${label}</b>`, step }));
      nodes.forEach(([title, sub, engine], i) => {
        const d = i * 280;
        items.push(node({ id: `n${n}${i}`, x: 210 + i * 227, y, w: 185, h: 96, cls: 'sm', title, sub, step, d, cur: engine ? '4-5' : null, dim: engine ? null : '4-5' }));
        if (i) items.push(edge({ id: `e${n}${i}`, from: `n${n}${i - 1}.r`, to: `n${n}${i}.l`, step, d: d - 120 }), packet({ edge: `e${n}${i}`, step, d: d - 100 }));
      });
      items.push(
        text({ x: 210, y: y + 110, w: 1100, html: caption, step: 5 }),
        edge({ from: `n${n}${nodes.length - 1}.r`, to: [1340, y + 48], step: 6 }),
      );
    });
    items.push(node({ x: 1340, y: 0, w: 100, h: 436, cls: 'bar', html: '<b>OS<br>+<br>CPU</b>', step: 6 }));
    return canvas(items) + support('Similar goals, different timing: <b>when</b> code becomes executable is what differs.');
  },
};

const NET = `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

[[mark route cur=2]]app.MapGet("/api/products/{id}"[[/mark]], async (
    [[mark bind cur=3]]int id,
    IProductService svc[[/mark]]) =>
{
    [[mark resp cur=5]]return[[/mark]] await [[mark svc cur=4]]svc.GetAsync(id)[[/mark]];
});

app.Run();`;

const NODE = `const express = require("express");
const app = express();

[[mark route cur=6]]app.get("/api/products/:id"[[/mark]], async (req, res) => {
    const product = await [[mark svc cur=6]]productService.getById[[/mark]]([[mark bind cur=6]]req.params.id[[/mark]]);
    [[mark resp cur=6]]res.json(product)[[/mark]];
});

app.listen(3000);`;

const PY = `from fastapi import FastAPI

app = FastAPI()

[[mark route cur=7]]@app.get("/api/products/{id}")[[/mark]]
async def get_product([[mark bind cur=7]]id: int[[/mark]]):
    [[mark resp cur=7]]return[[/mark]] await [[mark svc cur=7]]product_service.get_by_id(id)[[/mark]]`;

const tabSteps = ['net', 'net', 'net', 'net', 'net', 'net', 'node', 'py', 'py'];
const STAGES = [['1 · Route', 'method + path pattern'], ['2 · Binding', 'path value to argument'], ['3 · Service call', 'business logic'], ['4 · Response', 'object to JSON']];

const oneBackend: Slide = {
  id: 'one-backend',
  title: 'One backend, three implementations',
  subtitle: 'GET /api/products/42 in .NET, Node.js and Python.',
  minutes: 2,
  steps: [
    'The request enters; the .NET tab is shown.',
    '.NET: route definition.',
    '.NET: parameter binding.',
    '.NET: service call.',
    '.NET: response.',
    'Node.js (Express): the same four parts, highlighted together.',
    'Python (FastAPI): the same four parts.',
    'Introductory comparison only: DI, startup configuration and production behavior differ.',
  ],
  notes: {
    explain: 'Requirement: GET /api/products/42 returns the product. Every framework needs the same four parts: a route, parameter binding, a call into business logic, a response. Walk them in .NET, then show Node.js and Python side by side.',
    points: [
      'Route: method and path pattern.',
      'Binding: the {id} / :id segment becomes a handler argument.',
      'Service call: the handler awaits business logic.',
      'Response: the result is serialized as the HTTP response.',
      'This is an introductory comparison. DI, startup configuration and production behavior differ.',
    ],
    example: 'The .NET snippet assumes IProductService is registered in builder.Services. In Node.js req.params.id is a string. FastAPI needs an ASGI server such as uvicorn to run.',
    clarify: 'Clicking a tab overrides the current step; the next press moves to the next step again. None of this is a recommendation of one stack.',
    time: '2 min: 70s .NET, 25s each for Node.js and Python.',
    transition: 'Let us pull the whole chapter together.',
  },
  onStep: (el, step, setView) => setView(el, 'tab', tabSteps[step]),
  render: () => {
    const items = [
      node({ id: 'req', x: 0, y: 0, w: 380, h: 56, cls: 'mono', title: 'GET /api/products/42', step: 1 }),
      edge({ id: 'in', from: 'req.b', to: [150, 96], step: 1, cls: 'accent' }),
      packet({ edge: 'in', step: 1 }),
      button({ x: 440, y: 0, w: 140, h: 56, label: '.NET', set: 'tab:net', cls: 'tab', step: 1 }),
      button({ x: 596, y: 0, w: 140, h: 56, label: 'Node.js', set: 'tab:node', cls: 'tab', step: 1 }),
      button({ x: 752, y: 0, w: 128, h: 56, label: 'Python', set: 'tab:py', cls: 'tab', step: 1 }),
      code({
        x: 0, y: 96, w: 860, h: 424, step: 1,
        variants: [
          { show: 'tab:net', file: 'Program.cs', lang: 'csharp', src: NET },
          { show: 'tab:node', file: 'server.js (Express)', lang: 'js', src: NODE },
          { show: 'tab:py', file: 'main.py (FastAPI)', lang: 'py', src: PY },
        ],
      }),
    ];
    STAGES.forEach(([title, sub], i) => {
      items.push(node({ x: 920, y: 96 + i * 104, w: 520, h: 84, cls: 'band', title, sub, step: 2, until: 8, d: 0, cur: `${i + 2},6-7` }));
    });
    items.push(node({
      x: 920, y: 96, w: 520, h: 300, cls: 'panel', step: 8,
      html: '<b>Not identical in practice</b><div class="row"><code>.NET</code>IProductService must be registered in builder.Services</div><div class="row"><code>Node.js</code>req.params.id is a string: convert it yourself</div><div class="row"><code>Python</code>needs an ASGI server such as uvicorn</div>',
    }));
    return canvas(items) + support('Same requirement, three stacks. An introductory comparison, not a recommendation.');
  },
};

const CHAIN = [
  ['.NET is a platform', 'runtime + libraries + languages'],
  ['C# is compiled into IL', 'Roslyn writes the assembly'],
  ['The CLR manages execution', 'memory, GC, threads'],
  ['The JIT produces native code', 'on demand, per method'],
  ['NuGet manages dependencies', 'PackageReference and restore'],
  ['The dotnet CLI builds and publishes', 'new · build · run · publish'],
];

const READY = '$ dotnet run\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:5000\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.';

const recap: Slide = {
  id: 'recap',
  title: 'Recap',
  subtitle: 'From C# source to a running backend.',
  minutes: 1.5,
  steps: [...CHAIN.map(([t]) => t), 'You now know what happens between writing C# code and running a .NET application.', 'The application is ready: the host started and bound a port. No request handled yet.'],
  notes: {
    explain: 'Rebuild the chain one link per press, one sentence each. End on the final line, then point at the next chapter.',
    points: [
      '.NET is a platform: runtime, libraries, languages.',
      'C# is compiled into IL by Roslyn; the IL lives in assemblies.',
      'The CLR loads and manages execution, including garbage collection.',
      'The JIT turns IL into native code on demand.',
      'NuGet manages dependencies; restore is not compile.',
      'The dotnet CLI builds, runs and publishes.',
      'Last step, "The application is ready": the lines are what dotnet run prints. The port is an example; yours comes from launchSettings.json or configuration.',
      'A successful build is not a serving application. The host must start, bind the port and build the middleware pipeline first.',
      'The socket is bound and no request has been handled yet. The code is compiled and loaded, but nothing is executing for a client.',
      'Kestrel, the HTTP server built into ASP.NET Core and running inside your process, is what accepts the connection. Often a reverse proxy (Nginx, IIS, YARP) sits in front of it.',
      'Hand-off: Chapter 2 opens with the first bytes of an HTTP request arriving at that socket.',
      'Analogy: the restaurant is open, staffed and lit, but no guest has walked in yet.',
      'Ask the room: "Who accepts the connection?" (Kestrel.)',
    ],
    example: 'Write a controller, dotnet build, dotnet publish in CI, run the published app in a container: every link of the chain appears in that path.',
    clarify: 'If someone asks about Native AOT or ReadyToRun: they change when native code is produced, not the chain itself.',
    time: '1.5 min: 6 links at 8s, 40s on the ready state and hand-off.',
    transition: 'Next: Chapter 2, Web Servers. Our app now runs and is listening. What happens when the first request arrives?',
  },
  render: () => {
    const items = [];
    CHAIN.forEach(([title, sub], i) => {
      items.push(node({ id: `c${i}`, x: 0, y: i * 82, w: 830, h: 62, cls: 'band', title, sub, step: i + 1, cur: String(i + 1) }));
      if (i) items.push(edge({ from: `c${i - 1}.b`, to: `c${i}.t`, step: i + 1 }));
    });
    items.push(
      text({ x: 870, y: 40, w: 570, cls: 'big', html: 'You now know what happens between writing C# code and running a .NET application.', step: 7, until: 8 }),
      code({
        x: 870, y: 0, w: 570, h: 212, file: 'terminal', badge: 'example port', lang: 'term', cls: 'term sm', step: 8,
        src: READY,
      }),
      text({ x: 870, y: 232, w: 570, html: '<b>Kestrel</b> has bound the socket. No request handled yet.', step: 8 }),
      text({ x: 870, y: 300, cls: 'pill accent', html: 'Next: Chapter 2 · Web Servers', step: 7 }),
      text({ x: 870, y: 352, w: 570, html: 'Chapter 2 starts with <b>the first HTTP request</b>.', step: 8 }),
    );
    return canvas(items) + support(
      { html: 'One chain, from source file to running service.', until: 8 },
      { html: 'Build succeeded is not the same as serving: the host must start and bind a port.', step: 8 },
    );
  },
};

export const section: Section = {
  id: 'other-platforms', title: 'How Node.js and Python Execute', minutes: 6, slides: [threePipelines, oneBackend, recap],
};
