import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, button, raw, code, canvas, support, tree } = Diagram;

const twoGenerations: Slide = {
  id: 'two-generations',
  title: 'Two generations of .NET',
  subtitle: 'Know which .NET you are looking at: Framework or modern .NET.',
  minutes: 1.5,
  steps: [
    '.NET Framework, 1.0 (2002) to 4.8.1 (2022): Windows apps and older ASP.NET.',
    'Windows-only; still supported with Windows, no new major versions.',
    '.NET Core: the cross-platform rewrite, 1.0 (2016) to 3.1 (2019).',
    'Naming transition: Core 3.1 becomes .NET 5 (2020); "Core" dropped, 4 skipped.',
    '.NET 6, 7, 8, 9 follow, one release a year.',
    '.NET 10 (LTS) is this lecture\'s target; .NET 11 is the latest STS (GA Nov 2026).',
  ],
  notes: {
    explain: 'Two lanes. Legacy: .NET Framework, Windows-only, ends at 4.8.1. Modern: .NET Core, renamed .NET 5, then yearly releases. They are different products, not versions of one line you upgrade in place.',
    points: [
      '.NET Framework 4.8.1 (2022) is still supported as part of Windows but gets no new major versions.',
      '.NET Core 1.0 (2016) was the cross-platform, open-source rewrite; 3.1 was the last Core.',
      '.NET 5 dropped "Core". Version 4 was skipped to avoid confusion with Framework 4.x.',
      'Even-numbered releases are LTS (3 years of support); odd-numbered are STS (now 2 years).',
      'As of today (Dec 2026): .NET 10 is the current LTS (Nov 2025); .NET 11 is the latest STS (GA Nov 10, 2026). .NET 8 and 9 support ended Nov 10, 2026.',
    ],
    example: 'A company\'s 2012 invoicing app on .NET Framework 4.x keeps running on Windows Server, while all its new microservices target modern .NET on Linux containers.',
    clarify: '"Core" is only a historic name. Today it is simply ".NET". If someone says ".NET Core", ask which version they mean.',
    time: '1.5 min: 30s Framework, 30s Core and rename, 30s the modern line and LTS/STS.',
    transition: 'Now that the two lanes are clear, what actually differs between them?',
  },
  render: () => {
    const chips = [[5, 2020], [6, 2021], [7, 2022], [8, 2023], [9, 2024], [10, 2025], [11, 2026]];
    const items = [
      text({ x: 0, y: 0, cls: 'lane', html: 'Legacy', step: 1 }),
      node({ id: 'fw1', x: 0, y: 34, w: 240, h: 96, title: '.NET Framework', sub: '1.0 · 2002', step: 1 }),
      node({ id: 'fw2', x: 320, y: 34, w: 240, h: 96, title: '.NET Framework', sub: '4.8.1 · 2022', step: 1 }),
      edge({ from: 'fw1.r', to: 'fw2.l', step: 1 }),
      text({ x: 620, y: 44, w: 820, html: 'Windows desktop and older ASP.NET apps, on the traditional CLR', step: 1 }),
      text({ x: 620, y: 92, cls: 'pill accent', html: 'Windows-only', step: 2 }),
      text({ x: 820, y: 94, w: 620, html: 'Supported with Windows; no new major versions', step: 2 }),

      text({ x: 0, y: 190, cls: 'lane', html: 'Modern .NET', step: 3 }),
      node({ id: 'c1', x: 0, y: 224, w: 170, h: 96, title: '.NET Core', sub: '1.0 · 2016', step: 3, dim: 6 }),
      node({ id: 'c2', x: 210, y: 224, w: 170, h: 96, title: '.NET Core', sub: '3.1 · 2019', step: 3, dim: 6 }),
      edge({ from: 'c1.r', to: 'c2.l', step: 3 }),
      text({ x: 0, y: 334, cls: 'pill', html: 'Cross-platform', step: 3 }),
      text({ x: 210, y: 334, w: 360, html: '"Core" dropped. 4 skipped to avoid a clash with Framework 4.x.', step: 4 }),
      edge({ from: 'c2.r', to: [440, 272], step: 4 }),
    ];
    chips.forEach(([v, year], i) => {
      const step = v === 5 ? 4 : v <= 9 ? 5 : 6;
      items.push(node({
        id: `n${v}`, x: 440 + i * 140, y: 224, w: 112, h: 96, title: `.NET ${v}`, sub: String(year), step,
        cls: 'sm', cur: v === 10 ? 6 : null, dim: v <= 9 ? 6 : null, d: v >= 6 && v <= 9 ? (v - 6) * 120 : 0,
      }));
      if (v > 5) items.push(edge({ from: `n${v - 1}.r`, to: `n${v}.l`, step, d: v <= 9 ? (v - 6) * 120 : 0 }));
    });
    items.push(
      text({ x: 620, y: 336, w: 520, html: '.NET 5 to 9: out of support<br>(8 and 9 ended Nov 10, 2026)', step: 6 }),
      text({ x: 1154, y: 334, cls: 'pill accent', html: 'LTS', step: 6 }),
      text({ x: 1294, y: 334, cls: 'pill', html: 'STS', step: 6 }),
      text({ x: 960, y: 392, w: 480, cls: 'mid', html: '<b class="accent">This lecture targets .NET 10</b>', step: 6 }),
      text({ x: 0, y: 452, w: 900, html: 'Even numbers are LTS (3 years). Odd numbers are STS (2 years).', step: 6 }),
    );
    return canvas(items) + support('.NET Framework is a separate product. Modern .NET starts with .NET Core.');
  },
};

const comparison: Slide = {
  id: 'framework-vs-modern',
  title: '.NET Framework vs modern .NET',
  subtitle: 'What changed between the two generations.',
  minutes: 1.5,
  steps: [
    'Operating system: Windows only vs cross-platform.',
    'Runtime: CLR vs CoreCLR.',
    'Source: reference source only vs open source (MIT).',
    'Performance: older architecture vs modern optimizations.',
    'Tooling: MSBuild / Visual Studio-centric vs the dotnet CLI.',
    'Deployment: Windows / IIS vs several deployment models.',
    'Installation: Framework 4.x installs in place; modern .NET installs side by side.',
  ],
  notes: {
    explain: 'One row per press. Read left (Framework) then right (modern .NET) and give one sentence of consequence per row.',
    points: [
      'OS: modern .NET runs on Linux, macOS and Windows; Framework is Windows-only.',
      'Runtime: Framework runs on the CLR; modern .NET commonly runs on CoreCLR (other runtimes such as Mono exist for some targets).',
      'Source: Framework has reference source only; modern .NET is MIT-licensed, github.com/dotnet/runtime.',
      'Performance: tiered JIT, Span<T>, dynamic PGO and many library optimizations.',
      'Tooling: the dotnet CLI works the same on every OS and in CI.',
      'Deployment: framework-dependent, self-contained, containers, single-file, Native AOT.',
      'Installation: Framework 4.x installs in place, so 4.8 replaces earlier 4.x on the machine. Modern .NET versions install side by side: .NET 8, 9 and 10 can all be on one server, and each app picks one.',
    ],
    example: 'A Linux container image running an API is only possible on modern .NET; a Framework app needs Windows and usually IIS.',
    clarify: 'This is not a quality judgement of Framework. It is mature and supported, just frozen. New backends target modern .NET.',
    time: '1.5 min: about 12s per row.',
    transition: 'Theory is nice, but how do you find out which .NET your own app uses?',
  },
  render: () => {
    const rows = [
      ['OS', 'Windows only', 'Cross-platform: Linux, macOS, Windows'],
      ['Runtime', 'CLR', 'CoreCLR (commonly)'],
      ['Source', 'Reference source only', 'Open source (MIT), github.com/dotnet/runtime'],
      ['Performance', 'Older architecture', 'Modern optimizations: tiered JIT, Span&lt;T&gt;, PGO'],
      ['CLI', 'Older tooling, MSBuild / Visual Studio-centric', '<code>dotnet</code> CLI'],
      ['Deployment', 'Traditional Windows / IIS', 'Framework-dependent, self-contained, containers, single-file, Native AOT'],
      ['Install', 'In place: 4.8 replaces earlier 4.x', 'Side by side: several versions on one machine'],
    ];
    const html = '<div class="cmp">'
      + '<div class="row head" data-step="1"><span></span><span>.NET Framework</span><span class="r">Modern .NET</span></div>'
      + rows.map(([k, l, r], i) => `<div class="row" data-step="${i + 1}"><span class="k">${k}</span><span class="l">${l}</span><span class="r">${r}</span></div>`).join('')
      + '</div>';
    return canvas([raw({ html })]) + support('Same C#, different runtime, tooling and reach underneath.');
  },
};

const WHICH = {
  net10: { title: 'Modern .NET 10', sub: 'Current LTS · cross-platform' },
  net8: { title: 'Modern .NET 8', sub: 'Earlier LTS · support ended Nov 10, 2026' },
  net48: { title: '.NET Framework 4.8', sub: 'Windows only · the legacy generation' },
};

const csproj = (sdk: string, tfm: string) => `<Project Sdk="${sdk}">
  <PropertyGroup>
    <TargetFramework>[[mark tf cur=3-5]]${tfm}[[/mark]]</TargetFramework>
  </PropertyGroup>
</Project>`;

const PROGRAM = `var builder = [[mark cb cur=8]]WebApplication.CreateBuilder[[/mark]](args);
[[mark sv cur=8]]builder.Services[[/mark]].AddOpenApi();
var app = [[mark bd cur=8]]builder.Build[[/mark]]();
app.MapOpenApi();
[[mark mp cur=8]]app.MapGet[[/mark]]("/ping", () => "ok");
[[mark rn cur=8]]app.Run[[/mark]]();`;

const whichDotnet: Slide = {
  id: 'which-dotnet',
  title: 'Which .NET does our app use?',
  subtitle: 'The answer is in each project\'s .csproj file.',
  minutes: 2,
  steps: [
    'Solution layout: MyApp.Api and MyApp.Worker projects, each with its own .csproj.',
    'Zoom into MyApp.Api.csproj (illustrative).',
    'TargetFramework names the .NET version: net10.0 is modern .NET 10.',
    'Toggle to net8.0: modern .NET 8.',
    'Toggle to net48: .NET Framework 4.8, Windows only.',
    'Projects in one solution can target different versions: open each .csproj.',
    'Zoom out to one generated project: dotnet new webapi -n MyApp.Api on .NET 10 (illustrative).',
    'Program.cs is the entry point: CreateBuilder, Services, Build, Map, Run.',
    'Which files are yours, which are generated (bin/, obj/), which are downloaded (~/.nuget/packages).',
  ],
  notes: {
    explain: 'Start from the repository, not the slide: a solution holds several projects and each .csproj states its own target. Zoom into the Api project and point at TargetFramework.',
    points: [
      'The Sdk attribute chooses the build SDK: Microsoft.NET.Sdk.Web for APIs, Microsoft.NET.Sdk.Worker for workers.',
      'TargetFramework: net10.0 = modern .NET 10; net8.0 = modern .NET 8; net48 = .NET Framework 4.8.',
      'The example files are illustrative, not from a real repository.',
      'Do not assume one version per solution; inspect every project.',
      'To see what is installed: dotnet --list-sdks, dotnet --list-runtimes, and dotnet --info for everything including the OS and RID.',
      'Project anatomy (dotnet new webapi -n MyApp.Api, .NET 10): MyApp.Api.csproj, Program.cs, appsettings.json plus appsettings.Development.json, Properties/launchSettings.json and MyApp.Api.http for sample requests.',
      'Program.cs is the entry point. WebApplication.CreateBuilder creates the builder, builder.Services registers services (dependency injection), Build creates the app, MapOpenApi serves the OpenAPI document (Development only in the template), Map... defines endpoints, Run starts the host and blocks.',
      'Controllers/, Services/ and Models/ are team conventions, not template output. The template creates a Controllers folder only with --use-controllers.',
      'Yours: the .csproj, Program.cs, appsettings and any folders you add. Generated: bin/ and obj/, recreated by every build. Downloaded: packages in ~/.nuget/packages, filled by restore.',
    ],
    example: 'During an upgrade MyApp.Api is already on net10.0 while MyApp.Worker still targets net8.0, so each needs its own runtime in its container image.',
    clarify: 'The net48 variant uses the plain Microsoft.NET.Sdk: ASP.NET Core (the Web SDK) does not target .NET Framework in current versions. Click the values to try them.',
    time: '2 min: 15s tree, 25s zoom, 30s toggle and callout, 50s project anatomy.',
    transition: 'We know which .NET we target and what a project looks like on disk. Now: what happens to a C# file on its way to running code?',
  },
  onStep: (el, step, setView) => setView(el, 'tfm', step === 4 ? 'net8' : step === 5 ? 'net48' : 'net10'),
  render: () => {
    const treeLines = ['MyApp/', '├─ MyApp.Api/', '│  └─ <span class="ln" data-cur="2-6">MyApp.Api.csproj</span>', '├─ MyApp.Worker/', '│  └─ MyApp.Worker.csproj', '└─ MyApp.slnx'];
    const meaning = Object.entries(WHICH).map(([k, v]) => `<div data-show="tfm:${k}"><b>${v.title}</b><span class="sub">${v.sub}</span></div>`).join('');
    const gone = 7; // steps 1-6 are the .NET-version story; 7-9 swap in the project anatomy
    const anatomy = tree([
      ['MyApp.Api/'], ['├─ ', 'MyApp.Api.csproj', 'project file'], ['├─ ', 'Program.cs', 'entry point', 8], ['├─ ', 'appsettings.json', 'configuration'],
      ['├─ ', 'appsettings.Development.json', 'dev overrides'], ['├─ Properties/'], ['│  └─ ', 'launchSettings.json', 'local run profiles'], ['└─ ', 'MyApp.Api.http', 'sample requests'],
    ]);
    const card = (x: number, title: string, ...lines: string[]) => node({
      x, y: 336, w: 460, h: 176, cls: 'panel', step: 9,
      html: `<b>${title}</b>${lines.map((l) => `<span class="sub">${l}</span>`).join('')}`,
    });
    return canvas([
      text({ x: 0, y: 0, html: `<div class="tree">${treeLines.join('\n')}</div>`, step: 1, until: gone }),
      edge({ from: [450, 96], to: [600, 96], step: 2, until: gone, cls: 'accent' }),
      code({
        id: 'csproj', x: 600, y: 0, w: 840, h: 262, cls: 'zoom', step: 2, until: gone, badge: 'illustrative',
        variants: [
          { show: 'tfm:net10', file: 'MyApp.Api.csproj', lang: 'xml', src: csproj('Microsoft.NET.Sdk.Web', 'net10.0') },
          { show: 'tfm:net8', file: 'MyApp.Api.csproj', lang: 'xml', src: csproj('Microsoft.NET.Sdk.Web', 'net8.0') },
          { show: 'tfm:net48', file: 'MyApp.Api.csproj', lang: 'xml', src: csproj('Microsoft.NET.Sdk', 'net48') },
        ],
      }),
      button({ x: 600, y: 296, w: 160, h: 56, label: 'net10.0', set: 'tfm:net10', step: 3, until: gone }),
      button({ x: 776, y: 296, w: 160, h: 56, label: 'net8.0', set: 'tfm:net8', step: 3, until: gone }),
      button({ x: 952, y: 296, w: 160, h: 56, label: 'net48', set: 'tfm:net48', step: 3, until: gone }),
      text({ x: 1136, y: 308, w: 300, html: 'click to try', step: 3, until: gone }),
      text({ x: 600, y: 392, w: 840, cls: 'pk', html: meaning, step: 3, until: gone }),
      node({
        x: 0, y: 290, w: 520, h: 190, cls: 'panel', step: 6, until: gone,
        html: '<b>Check every project</b><div class="row"><code>MyApp.Api</code>net10.0</div><div class="row"><code>MyApp.Worker</code>net8.0</div><span class="sub">illustrative: each project can differ</span>',
      }),
      text({ x: 0, y: 0, html: `<div class="tree">${anatomy}</div>`, step: gone }),
      code({
        x: 720, y: 0, w: 720, h: 300, file: 'Program.cs', lang: 'csharp', badge: 'illustrative', step: 8, src: PROGRAM,
      }),
      card(0, 'Yours', 'Program.cs, .csproj, appsettings', 'Controllers/ Services/ Models/ are team conventions'),
      card(490, 'Generated', 'bin/ and obj/', 'Build output, recreated by every build'),
      card(980, 'Downloaded', '~/.nuget/packages', 'Global cache, filled by restore'),
    ]) + support(
      { html: 'Do not assume one .NET version per solution. Open each project file.', until: gone },
      { html: 'A new project is a handful of files. Know which are yours.', step: gone },
    );
  },
};

export const section: Section = {
  id: 'dotnet-vs-framework', title: '.NET vs .NET Framework', minutes: 5, slides: [twoGenerations, comparison, whichDotnet],
};
