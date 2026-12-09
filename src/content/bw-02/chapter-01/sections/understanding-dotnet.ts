import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, canvas, support } = Diagram;

const whatIsDotnet: Slide = {
  id: 'what-is-dotnet',
  title: 'What is .NET?',
  subtitle: '.NET is a development platform, not just a language.',
  minutes: 2.5,
  steps: [
    'Operating system at the bottom: Linux, Windows or macOS.',
    '.NET runtime (the CLR) sits on the OS and executes managed apps.',
    '.NET libraries on the runtime: collections, HTTP, JSON, IO, networking.',
    'Languages on top: C# and F#.',
    'Runtime, libraries and languages together are the .NET platform.',
    'ASP.NET Core is a web framework: libraries built on top of .NET, not a runtime.',
    'Console apps and worker services do not use it (workers use Microsoft.Extensions.Hosting).',
  ],
  notes: {
    explain: 'Open with a question: you wrote GET /api/products/42 in C#. What is actually listening on port 5000? Most answers say "C#", but that is the language, not the process. C# is a language. .NET is the platform around it: a runtime (the CLR) that executes managed code, the base libraries, and the SDK to build and ship. Build the stack from the bottom up, then add ASP.NET Core as a separate layer on top.',
    points: [
      'The OS is outside .NET; the same .NET code runs on Linux, Windows and macOS.',
      'The runtime (the CLR) executes managed code and provides services such as memory management.',
      'Libraries (collections, HTTP, JSON, IO, networking) are reused, not rewritten per app.',
      'C# and F# are languages that target the same runtime and libraries.',
      'Four names get mixed up in standups. C# is the language. .NET is the platform: CLR, base libraries and the SDK that builds your code. ASP.NET Core is the web framework. The CLR is the engine inside .NET that runs your code.',
      'ASP.NET Core is a set of libraries on top of .NET: routing, middleware and Kestrel, the HTTP server. It is not a runtime.',
      'Console apps and worker services run on .NET without ASP.NET Core. Workers use Microsoft.Extensions.Hosting.',
      'Dependency injection is not ASP.NET Core only: Microsoft.Extensions.DependencyInjection is shared by web apps, workers and consoles.',
      'Analogy: C# is the language you speak. .NET is the country it is spoken in: shared laws (the runtime), roads (the libraries), public services (the framework).',
      'Ask the room: "Is C# the same thing as .NET?" Let three people answer before you correct anything.',
    ],
    example: 'A frontend engineer calls fetch() and gets HTTP for free from the browser. In .NET, HttpClient in the libraries gives the same convenience on the server.',
    clarify: '"Learning .NET" is not "learning C#". C# is the syntax; the platform is what makes the program run. "ASP.NET Core" is not a runtime: if someone says "we run on ASP.NET Core", the runtime underneath is still .NET.',
    time: '2.5 min: 30s per layer for the first three, 30s for the bracket, 45s for ASP.NET Core and what does not use it.',
    transition: 'One platform, so what kinds of applications can we build with it?',
  },
  render: () => canvas([
    node({ id: 'lang', x: 120, y: 20, w: 900, h: 96, cls: 'band', title: 'Languages', sub: 'C#  ·  F#', step: 4, cur: '5' }),
    node({ id: 'lib', x: 120, y: 134, w: 900, h: 96, cls: 'band', title: '.NET libraries', sub: 'collections · HTTP · JSON · IO · networking', step: 3, cur: '5' }),
    node({ id: 'rt', x: 120, y: 248, w: 900, h: 96, cls: 'band', title: '.NET runtime', sub: 'CLR · executes managed apps', step: 2, cur: '5' }),
    node({ id: 'os', x: 120, y: 362, w: 900, h: 96, cls: 'band os', title: 'Operating system', sub: 'Linux · Windows · macOS', step: 1 }),
    edge({ from: [1040, 20], via: [[1068, 20], [1068, 344]], to: [1040, 344], head: false, cls: 'accent', step: 5 }),
    text({ x: 1100, y: 150, w: 340, html: '<b class="accent" style="font-size:44px">.NET</b><br>the development platform', step: 5 }),
    node({ x: 1100, y: 270, w: 340, h: 96, cls: 'violet', title: 'ASP.NET Core', sub: 'web framework on top of .NET', step: 6, cur: '6-7' }),
    edge({ from: [1100, 318], to: [1072, 318], cls: 'accent', step: 6 }),
    node({
      x: 1100, y: 384, w: 340, h: 126, cls: 'notice', step: 7,
      html: '<b>Not a runtime</b><span class="sub">Console apps and workers skip it. Workers use Microsoft.Extensions.Hosting.</span>',
    }),
  ]) + support(
    { html: 'C# is one language. <b>.NET</b> is the platform that runs it and supplies its libraries.', until: 6 },
    { html: '<b>ASP.NET Core</b> is web libraries on top of .NET: routing, middleware, Kestrel. Not a runtime.', step: 6 },
  ),
};

const whatCanWeBuild: Slide = {
  id: 'what-can-we-build',
  title: 'What can we build?',
  subtitle: 'One platform, many kinds of apps. Today we focus on the backend.',
  minutes: 1.5,
  steps: [
    '.NET at the centre.',
    'Web APIs with ASP.NET Core.',
    'Background workers with Worker Services.',
    'Console apps.',
    'Desktop apps.',
    'Mobile apps.',
    'Today\'s focus: Web APIs and background workers.',
    'Kestrel: the HTTP server inside an ASP.NET Core app, often behind a reverse proxy.',
  ],
  notes: {
    explain: 'Show breadth first, then narrow. Every branch uses the same runtime and base libraries; only the app model on top differs. End on the two branches this course is about.',
    points: [
      'Web APIs: ASP.NET Core serves HTTP.',
      'Kestrel is the cross-platform HTTP server built into ASP.NET Core. It runs inside your app process, not as a separate program.',
      'In production Kestrel is often placed behind a reverse proxy such as Nginx, IIS (out-of-process) or YARP. Details come in Chapter 2.',
      'Background workers: Worker Services run long-lived jobs without HTTP.',
      'Console apps: tools, scripts, batch jobs.',
      'Desktop and mobile: not covered here.',
      'BW-02 is about backends: APIs and background services.',
    ],
    example: 'A product catalog: an API serves products, a worker sends price-change emails from a queue, a console tool backfills data once.',
    clarify: 'Desktop frameworks differ in platform reach (WPF and WinForms are Windows-only; MAUI targets mobile and desktop). We do not go deeper.',
    time: '1.5 min: 10s per branch, 20s on the focus, 20s on Kestrel.',
    transition: 'Before we dive into backends, one question: which .NET are we even talking about?',
  },
  render: () => {
    const rows = [
      ['Web APIs', 'ASP.NET Core'], ['Background workers', 'Worker Services'], ['Console apps', 'command-line tools'],
      ['Desktop apps', 'WPF · WinForms · MAUI'], ['Mobile apps', '.NET MAUI'],
    ];
    const items = [node({ id: 'hub', x: 0, y: 188, w: 260, h: 120, cls: 'hub', title: '.NET', step: 1 })];
    rows.forEach(([title, sub], i) => {
      const y = 10 + i * 100, cy = y + 38, focus = i < 2;
      items.push(node({ id: `b${i}`, x: 500, y, w: 560, h: 76, cls: 'band', title, sub, step: i + 2, cur: focus ? '7-8' : null, dim: focus ? null : '7-8' }));
      items.push(edge({ from: [260, 248], via: [[380, 248], [380, cy]], to: [500, cy], step: i + 2 }));
    });
    items.push(
      edge({ from: [1090, 10], via: [[1114, 10], [1114, 186]], to: [1090, 186], head: false, cls: 'accent', step: 7 }),
      text({ x: 1146, y: 62, w: 290, html: '<b class="accent">Backend focus</b><br>APIs and background services', step: 7 }),
      node({
        x: 1100, y: 236, w: 340, h: 240, cls: 'panel', step: 8,
        html: '<span class="tag">inside Web APIs</span><b>Kestrel</b><span class="sub">Built-in HTTP server. Runs inside your app process.</span><span class="sub">Often behind Nginx, IIS or YARP.</span>',
      }),
    );
    return canvas(items) + support('Same runtime and libraries underneath, a different app model on top.');
  },
};

export const section: Section = {
  id: 'understanding-dotnet', title: 'Understanding .NET', minutes: 4, slides: [whatIsDotnet, whatCanWeBuild],
};
