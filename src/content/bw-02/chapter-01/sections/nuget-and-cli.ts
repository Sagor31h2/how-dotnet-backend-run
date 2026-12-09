import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, button, packet, canvas, support, tree } = Diagram;

const packages = [['Microsoft.AspNetCore.OpenApi', 'OpenAPI document'], ['Swashbuckle.AspNetCore.SwaggerUI', 'Swagger UI page'], ['Microsoft.EntityFrameworkCore.InMemory', 'in-memory database']];

const whatIsNuget: Slide = {
  id: 'what-is-nuget',
  title: 'What is NuGet?',
  subtitle: 'Reuse packages instead of rewriting them.',
  minutes: 2,
  steps: [
    'The problem: HTTP, JSON, PostgreSQL. Write it all yourself?',
    'MyApp.Api depends on packages instead.',
    'nuget.org is the package source they are downloaded from.',
    'Packages can depend on packages: a transitive dependency.',
    'Inside a package: compiled assemblies and a .nuspec.',
    'Some things need no package: they are in the base libraries.',
  ],
  notes: {
    explain: 'Open with the problem every backend has: drivers, logging, validation. NuGet is the package manager: a package is a versioned bundle of compiled code, and a project lists what it needs.',
    points: [
      'A package is a .nupkg file (a zip) with compiled assemblies and metadata.',
      'The .nuspec holds id, version and dependencies.',
      'The project declares dependencies in the .csproj; restore downloads them.',
      'Packages land in the global packages folder (~/.nuget/packages) and restore writes obj/project.assets.json.',
      'Transitive dependencies are resolved automatically (Microsoft.EntityFrameworkCore.InMemory needs Microsoft.EntityFrameworkCore, for example).',
      'HttpClient and System.Text.Json ship with the base libraries: no package needed.',
    ],
    example: 'MyApp.Api needs an OpenAPI document and a Swagger page. Instead of writing either, it adds packages: Microsoft.AspNetCore.OpenApi and Swashbuckle.AspNetCore.SwaggerUI.',
    clarify: 'These are the packages in the demo app (MyApp.Api), with its real versions. Which package to choose is a design decision, not something this slide recommends.',
    time: '2 min: 25s problem, 50s the graph, 45s package anatomy and base libraries.',
    transition: 'How does a project actually say "I need Microsoft.AspNetCore.OpenApi"? In the project file.',
  },
  render: () => {
    const items = [
      text({ x: 0, y: 150, w: 1440, cls: 'big mid', html: 'Need HTTP, JSON, PostgreSQL.<br><span class="accent">Write it all yourself?</span>', step: 1, until: 2 }),
      node({ id: 'app', x: 0, y: 200, w: 300, h: 110, title: 'MyApp.Api', sub: 'your project', step: 2 }),
    ];
    packages.forEach(([title, sub], i) => {
      const y = i * 100, cy = y + 38, d = i * 140;
      items.push(
        node({ id: `p${i}`, x: 400, y, w: 600, h: 76, title, sub, step: 2, d, cur: i === 0 ? 5 : null }),
        edge({ from: 'app.r', via: [[350, 255], [350, cy]], to: [400, cy], step: 2, d }),
        edge({ id: `dl${i}`, from: [1100, 110], via: [[1040, 110], [1040, cy]], to: [1000, cy], step: 3, d, cls: 'dashed' }),
        packet({ edge: `dl${i}`, step: 3, d }),
      );
    });
    items.push(
      node({ x: 1100, y: 60, w: 340, h: 100, title: 'nuget.org', sub: 'package source', step: 3 }),
      node({ id: 'tr', x: 400, y: 330, w: 600, h: 76, cls: 'dashed', title: 'Microsoft.EntityFrameworkCore', sub: 'transitive', step: 4 }),
      edge({ from: [700, 276], to: 'tr.t', cls: 'dashed', step: 4 }),
      text({ x: 720, y: 291, html: 'depends on', step: 4 }),
      node({
        x: 1070, y: 240, w: 370, h: 176, cls: 'panel', step: 5,
        html: '<b>Inside a .nupkg</b><span class="sub">a zip file, e.g. OpenApi 10.0.16</span><div class="row"><code>lib/</code>compiled .dll files</div><div class="row"><code>.nuspec</code>id, version, deps</div>',
      }),
      node({
        x: 0, y: 376, w: 440, h: 128, cls: 'notice', step: 6,
        html: '<b>No package needed</b><span class="sub">HttpClient and System.Text.Json are in the base libraries.</span>',
      }),
    );
    return canvas(items) + support('These are the real packages from the demo app. Not a recommendation.');
  },
};

const csproj = `<ItemGroup>
  <[[mark pr cur=2]]PackageReference[[/mark]] Include="[[mark nm cur=3]]Microsoft.AspNetCore.OpenApi[[/mark]]"
                    Version="[[mark ver cur=4]]10.0.16[[/mark]]" />
  <[[mark pr cur=2]]PackageReference[[/mark]] Include="[[mark nm cur=3]]Swashbuckle.AspNetCore.SwaggerUI[[/mark]]"
                    Version="[[mark ver cur=4]]11.0.1[[/mark]]" />
  <[[mark pr cur=2]]PackageReference[[/mark]] Include="[[mark nm cur=3]]Microsoft.EntityFrameworkCore.InMemory[[/mark]]"
                    Version="[[mark ver cur=4]]10.0.16[[/mark]]" />
</ItemGroup>`;

const projectFile: Slide = {
  id: 'project-file',
  title: 'The project file',
  subtitle: 'A package is one line in a .csproj.',
  minutes: 1.5,
  steps: [
    'An ItemGroup in the .csproj lists the dependencies.',
    'PackageReference: one element per package.',
    'Include names the package.',
    'Version pins which version.',
    'dotnet restore fetches packages into the global packages folder.',
    'Restored packages are available to the project at build time.',
  ],
  notes: {
    explain: 'The declaration is tiny: a name and a version. Restore does the work: resolve the graph, download what is missing, write the result for the build to read.',
    points: [
      'Restore is not compile. Restore fetches packages; build compiles code.',
      'dotnet build runs restore implicitly if needed.',
      'Packages are cached in the global packages folder (~/.nuget/packages).',
      'obj/project.assets.json records the resolved dependency graph, including transitive packages.',
      'The versions on the slide are the real ones from the demo app. Which version to use is your decision, not a recommendation.',
      'A PackageReference is a version requirement, not a file. Nothing compiles against a package that was not restored.',
      'Analogy: the .csproj is a recipe card; NuGet restore is the shopping trip. You cannot cook from a list of ingredients you never bought.',
    ],
    example: 'A fresh CI agent has an empty cache: restore downloads everything. On a developer laptop the global folder already has the packages, so restore finishes in a moment.',
    clarify: 'People often say "build failed to download a package". Restore failed; build only reported it because it ran restore first.',
    time: '1.5 min: 40s the XML, 50s restore.',
    transition: 'Restore, build, run, publish: these are all dotnet CLI commands. Let us meet the CLI.',
  },
  render: () => {
    const flow = [['dotnet restore', 'resolve and fetch'], ['nuget.org', 'download missing packages'], ['~/.nuget/packages', 'global packages folder'], ['obj/project.assets.json', 'resolved dependency graph']];
    const items = [
      code({ id: 'pf', x: 0, y: 0, w: 940, h: 340, file: 'MyApp.Api.csproj', badge: 'demo app', lang: 'xml', src: csproj, step: 1 }),
    ];
    flow.forEach(([title, sub], i) => {
      const d = i * 500;
      items.push(node({ id: `r${i}`, x: 1000, y: i * 110, w: 440, h: 72, cls: i === 0 ? 'mono' : '', title, sub, step: 5, d }));
      if (i) items.push(edge({ id: `rf${i}`, from: `r${i - 1}.b`, to: `r${i}.t`, step: 5, d: d - 250 }), packet({ edge: `rf${i}`, step: 5, d: d - 200 }));
    });
    items.push(
      node({ id: 'rb', x: 1000, y: 440, w: 440, h: 72, title: 'dotnet build', sub: 'compiler references the DLLs', step: 6, cur: 6 }),
      edge({ from: 'r3.b', to: 'rb.t', step: 6 }),
      node({
        x: 0, y: 392, w: 940, h: 100, cls: 'panel', step: 6,
        html: '<div class="row"><code>restore</code>fetches packages</div><div class="row"><code>build</code>compiles your code (runs restore first if needed)</div>',
      }),
    );
    return canvas(items) + support('Declare in the .csproj. Restore fetches. Build compiles.');
  },
};

type Cmd = { cmd: string; out: string; what: string; when: string; behind: string };
const CMDS: Record<string, Cmd> = {
  new: {
    cmd: 'dotnet new webapi -n MyApp.Api',
    out: 'The template "ASP.NET Core Web API" was created successfully.\n\nProcessing post-creation actions...\nRestoring ~/MyApp.Api/MyApp.Api.csproj:\nRestore succeeded.',
    what: 'Scaffolds a project from a template', when: 'Starting a new service', behind: 'Writes .csproj and Program.cs, then restores',
  },
  build: {
    cmd: 'dotnet build',
    out: '  MyApp.Api -> ~/MyApp.Api/bin/Debug/net10.0/MyApp.Api.dll\n\nBuild succeeded.\n    0 Warning(s)\n    0 Error(s)',
    what: 'Compiles the project into an assembly', when: 'Check that the code compiles', behind: 'Restore if needed, then Roslyn writes bin/Debug',
  },
  run: {
    cmd: 'dotnet run',
    out: 'Building...\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:5189\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.',
    what: 'Builds if needed, then starts the app', when: 'The local development loop', behind: 'Runs from bin/Debug; methods are JIT-compiled on demand',
  },
  publish: {
    cmd: 'dotnet publish -c Release',
    out: '  MyApp.Api -> ~/MyApp.Api/bin/Release/net10.0/MyApp.Api.dll\n  MyApp.Api -> ~/MyApp.Api/bin/Release/net10.0/publish/',
    what: 'Produces a deployment-ready folder', when: 'CI/CD, before building a container image', behind: 'Release build; app and dependencies copied to publish/',
  },
};

// Illustrative; the apphost is MyApp.Api.exe on Windows.
const PUBLISH = tree([
  ['publish/'], ['├─ ', 'MyApp.Api.dll', 'your code, as IL'], ['├─ ', 'MyApp.Api.deps.json', 'dependency graph'],
  ['├─ ', 'MyApp.Api.runtimeconfig.json', 'which runtime to use'], ['├─ ', 'appsettings.json', 'configuration'],
  ['├─ ', 'Microsoft.AspNetCore.OpenApi.dll ...', 'package DLLs'], ['├─ ', 'MyApp.Api(.exe)', 'apphost (.exe on Windows)'], ['└─ ', 'MyApp.Api.pdb', 'debug symbols'],
]);

const cliSteps = ['none', 'none', 'new', 'build', 'run', 'publish', 'publish', 'publish', 'publish'];

const dotnetCli: Slide = {
  id: 'dotnet-cli',
  title: 'The dotnet CLI',
  subtitle: 'Create, build, run and publish from the terminal.',
  minutes: 2.5,
  steps: [
    'Four commands to pick from, and an empty terminal.',
    'dotnet new: scaffold a project (pipeline appears).',
    'dotnet build: compile.',
    'dotnet run: build if needed, then run.',
    'dotnet publish: produce a deployment-ready folder.',
    'run is the dev inner loop; publish is for deployment.',
    'Inside publish/: the DLLs, deps.json, runtimeconfig.json, config, packages and the apphost.',
    'Default publish is framework-dependent: it needs a runtime. --self-contained bundles one.',
  ],
  notes: {
    explain: 'Walk the four commands in the order of a project\'s life. Each press selects a command; click any of them to jump around. The pipeline at the bottom shows which stages each command touches.',
    points: [
      'dotnet new creates files from a template.',
      'dotnet build restores if needed and compiles to bin/Debug.',
      'dotnet run builds if needed, then runs the app: the inner development loop.',
      'dotnet publish -c Release produces a folder you can deploy; options include --self-contained and -r linux-x64.',
      'Publish folder (illustrative): MyApp.Api.dll (your code as IL), MyApp.Api.deps.json (dependency graph), MyApp.Api.runtimeconfig.json (which runtime and version to use), appsettings.json, the package DLLs, the apphost executable (MyApp.Api on Linux, MyApp.Api.exe on Windows) and MyApp.Api.pdb (debug symbols).',
      'Default publish is framework-dependent: it ships IL, so the server needs the ASP.NET Core runtime installed, or a container base image that has it, such as mcr.microsoft.com/dotnet/aspnet:10.0.',
      'dotnet publish --self-contained -r linux-x64 bundles the runtime into the folder: bigger output, no runtime needed on the server.',
      'dotnet run is a development convenience: a Debug build plus the Development environment (from Properties/launchSettings.json).',
      'Ask the room: "What does dotnet run do that dotnet build does not?" (It builds first, then hosts the process.)',
      'Terminal output is a realistic sample; exact text varies by SDK version.',
    ],
    example: 'Locally: dotnet run while coding. In CI: dotnet publish -c Release, then copy the publish folder into a container image.',
    clarify: 'dotnet run is not how you deploy. It builds Debug output next to your source for fast iteration. Publish does not produce a self-contained executable by default: framework-dependent output still ships IL and needs the runtime on the server.',
    time: '2.5 min: 15s per command, 30s run versus publish, 40s publish folder, 20s deployment models.',
    transition: 'We know how .NET executes and ships code. How do Node.js and Python compare?',
  },
  onStep: (el, step, setView) => setView(el, 'cmd', cliSteps[step]),
  render: () => {
    const names = Object.keys(CMDS);
    const panes = (extra: (c: Cmd) => string) => names.map((k) => `<div data-show="cmd:${k}">${extra(CMDS[k])}</div>`).join('');
    const info = (c: Cmd) => `<div class="row"><code>what</code>${c.what}</div><div class="row"><code>when</code>${c.when}</div><div class="row"><code>behind</code>${c.behind}</div>`;
    const items = names.map((k, i) => button({ x: 0, y: i * 86, w: 520, h: 70, label: CMDS[k].cmd, set: `cmd:${k}`, step: 1 }));
    items.push(
      code({
        x: 560, y: 0, w: 880, h: 262, file: 'terminal', lang: 'term', cls: 'term', step: 1, until: 7,
        variants: [{ show: 'cmd:none', lang: 'term', file: 'terminal', src: '$ ' }, ...names.map((k) => ({ show: `cmd:${k}`, lang: 'term', file: 'terminal', src: `$ ${CMDS[k].cmd}\n${CMDS[k].out}` }))],
      }),
      node({ x: 560, y: 278, w: 880, h: 168, cls: 'panel', step: 2, until: 6, html: `<div class="pk" style="width:100%">${panes(info)}</div>` }),
      node({
        x: 560, y: 278, w: 880, h: 168, cls: 'panel', step: 6, until: 7,
        html: '<div class="row"><code>run</code>dev inner loop: builds if needed, runs from bin/Debug</div><div class="row"><code>publish</code>deployment: Release build into a folder you ship</div><div class="row"><code>options</code>--self-contained, -r linux-x64</div>',
      }),
      node({ x: 560, y: 0, w: 880, h: 340, cls: 'panel', step: 7, html: `<div class="tree">${PUBLISH}</div>` }),
      node({
        x: 560, y: 360, w: 880, h: 154, cls: 'panel', step: 8,
        html: '<div class="row"><code>default</code>framework-dependent: ships IL, server needs the ASP.NET Core runtime</div><div class="row"><code>image</code>mcr.microsoft.com/dotnet/aspnet:10.0 provides it in a container</div><div class="row"><code>bundle</code>--self-contained -r linux-x64 ships the runtime too</div>',
      }),
    );
    [['Source', 'cmd:new'], ['Restore', 'cmd:build,cmd:run,cmd:publish'], ['Build', 'cmd:build,cmd:run,cmd:publish'], ['Run / Publish', 'cmd:run,cmd:publish']].forEach(([title, lit], i) => {
      items.push(node({ id: `st${i}`, x: i * 380, y: 462, w: 300, h: 52, title, lit, step: 2, until: 7 }));
      if (i) items.push(edge({ from: `st${i - 1}.r`, to: `st${i}.l`, step: 2, until: 7 }));
    });
    return canvas(items) + support(
      { html: 'Every command is <b>dotnet</b> plus a verb. Same on Linux, macOS and Windows.', until: 7 },
      { html: 'Publish ships IL by default. The server needs a runtime unless you bundle one.', step: 7 },
    );
  },
};

export const section: Section = {
  id: 'nuget-and-cli', title: 'NuGet and the .NET CLI', minutes: 6, slides: [whatIsNuget, projectFile, dotnetCli],
};
