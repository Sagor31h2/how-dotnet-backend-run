import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, canvas, support, tree } = Diagram;

const TREE = tree([
  ['MyApp.Api/'],
  ['├── ', 'Program.cs', 'entry point', 2],
  ['├── ', 'appsettings.json', 'configuration', 3],
  ['├── ', 'appsettings.Development.json', 'dev overrides', 3],
  ['├── Properties/'],
  ['│   └── ', 'launchSettings.json', 'local profiles', 4],
  ['├── Controllers/'],
  ['│   └── ', 'ProductsController.cs', 'HTTP endpoints', 5],
  ['├── Services/'],
  ['│   └── ', 'ProductService.cs', 'business logic', 6],
  ['├── Models/'],
  ['│   └── ', 'Product.cs', 'data shapes', 6],
  ['└── ', 'MyApp.Api.csproj', 'project file', 7],
], 36);

const ROLES = [
  '<b>Program.cs</b>: the entry point. Registers services and builds the request pipeline.',
  '<b>appsettings.json</b>: configuration. <b>appsettings.Development.json</b> overrides it in Development.',
  '<b>launchSettings.json</b>: profiles for running locally (URLs, environment). Not deployed, not production config.',
  '<b>Controllers</b>: classes whose actions handle HTTP requests.',
  '<b>Services</b> hold business logic. <b>Models</b> and DTOs are the data shapes moving in and out.',
  '<b>MyApp.Api.csproj</b>: SDK, target framework (net10.0) and package references.',
];

const projectStructure: Slide = {
  id: 'project-structure',
  title: 'Anatomy of a Web API project',
  subtitle: 'One common layout for MyApp.Api, the example we follow all chapter.',
  minutes: 2.5,
  steps: [
    'A typical ASP.NET Core Web API project, MyApp.Api.',
    'Program.cs: entry point and composition.',
    'appsettings.json and its Development override: configuration.',
    'launchSettings.json: local launch profiles only.',
    'Controllers: HTTP request handling.',
    'Services and Models: business logic and data shapes.',
    'MyApp.Api.csproj: target framework and packages.',
    'A convention, not a rule: ASP.NET Core does not require these folders.',
  ],
  notes: {
    explain: 'Open the example project for the whole chapter: MyApp.Api, with one Product type and one ProductsController. Walk the tree file by file and say what each one is for. Then stress that only Program.cs and the .csproj are really required; the folders are a convention the team chose.',
    points: [
      'Program.cs runs first. In modern templates it uses top-level statements: no Main method, no Startup class.',
      'appsettings.json holds settings such as connection strings and logging levels. appsettings.{Environment}.json overrides it for that environment.',
      'launchSettings.json is read by dotnet run and Visual Studio on a developer machine. It sets URLs and ASPNETCORE_ENVIRONMENT. It is not used in production.',
      'Controllers/ is a convention for controller-based APIs. Minimal APIs often have no Controllers folder.',
      'Services/ and Models/ are your code. Larger projects split them into separate class library projects.',
      'MyApp.Api.csproj: Sdk="Microsoft.NET.Sdk.Web", <TargetFramework>net10.0</TargetFramework>, PackageReference items.',
      'Demo (45 s): dotnet new webapi --use-controllers -n MyApp.Api, then open the folder in the editor.',
    ],
    example: 'A frontend analogy: like a React app where src/components and src/services are team conventions; the bundler only cares about the entry point.',
    clarify: 'Folder names do not change behavior. Moving ProductsController.cs to another folder still works: controllers are discovered by type, not by path.',
    time: '2.5 min: about 20s per file group, 30s on conventions.',
    transition: 'Behind those files sits the framework itself. What building blocks does every ASP.NET Core app share?',
  },
  render: () => canvas([
    text({ x: 0, y: 0, html: `<div class="tree">${TREE}</div>`, step: 1 }),
    text({ x: 900, y: 20, w: 540, cls: 'caps stack', step: 2, until: 8, html: ROLES.map((r, i) => `<p data-cur="${i + 2}">${r}</p>`).join('') }),
    node({ x: 900, y: 300, w: 540, h: 160, cls: 'notice', step: 8, html: '<b>Convention, not requirement</b><span class="sub">Folders are a project choice. The framework finds controllers by type, not by path.</span>' }),
  ]) + support('Program.cs and MyApp.Api.csproj are essential. The folder layout is a team decision.'),
};

const BLOCKS = [
  ['Configuration', 'appsettings, env vars, command line', 'fw'],
  ['Dependency injection', 'the service container', 'fw'],
  ['Middleware pipeline', 'every request passes through', 'fw'],
  ['Routing', 'URL + method → endpoint', 'fw'],
  ['Controllers / Minimal APIs', 'endpoint handlers', 'fw'],
  ['Application services', 'ProductService: your rules', 'app'],
  ['Infrastructure', 'database, HTTP clients, queues', 'app'],
] as const;

const buildingBlocks: Slide = {
  id: 'app-building-blocks',
  title: 'The building blocks',
  subtitle: 'What the framework provides, and what your project adds.',
  minutes: 2.5,
  steps: [
    'Configuration: settings from files, environment variables and the command line.',
    'Dependency injection: a container that creates and supplies services.',
    'Middleware pipeline: components every request passes through.',
    'Routing: matches a URL and method to an endpoint.',
    'Controllers or Minimal APIs: where endpoint handlers live.',
    'Application services and infrastructure: your code, your database.',
    'The framework provides mechanisms; your project decides how to use them.',
  ],
  notes: {
    explain: 'Name the seven parts the rest of the chapter explains. The top five are ASP.NET Core mechanisms that every app has, configured differently. The bottom two are your code: business rules and access to databases and other services. The split matters when reading an unfamiliar project: know which parts are framework and which are team choices.',
    points: [
      'Configuration: IConfiguration merges several sources into one key/value view.',
      'Dependency injection: IServiceCollection at startup, IServiceProvider at run time.',
      'Middleware: ordered components such as exception handling, HTTPS redirection, authentication.',
      'Routing: maps method + path to an endpoint, with route values like {id}.',
      'Endpoints: controller actions or Minimal API handlers.',
      'Application services: plain C# classes with business logic, registered in DI.',
      'Infrastructure: EF Core DbContext, HttpClient, message queue clients.',
      'Order of this chapter: startup and DI, then middleware, then routing and endpoints, then one request end to end.',
    ],
    example: 'Two teams can build the same API with identical framework blocks and completely different project layouts: one with Clean Architecture projects, one with everything in a single project.',
    clarify: 'Patterns like Clean Architecture, repositories or MediatR are project conventions, not ASP.NET Core features.',
    time: '2.5 min: 15s per block, 45s on framework versus project.',
    transition: 'Everything starts in Program.cs. What happens, line by line, when it runs?',
  },
  render: () => {
    const items = [];
    BLOCKS.forEach(([title, sub, kind], i) => {
      items.push(node({ x: 0, y: i * 72, w: 760, h: 60, cls: `band ${kind === 'fw' ? 'violet' : ''}`, title, sub, step: Math.min(i + 1, 6), d: i === 6 ? 200 : 0, cur: kind === 'fw' ? '7' : null }));
    });
    items.push(
      edge({ from: [784, 0], via: [[808, 0], [808, 348]], to: [784, 348], head: false, cls: 'accent', step: 7 }),
      text({ x: 840, y: 140, w: 600, html: '<b class="accent">Framework provides</b><br>same mechanisms in every app', step: 7 }),
      edge({ from: [784, 360], via: [[808, 360], [808, 492]], to: [784, 492], head: false, step: 7 }),
      text({ x: 840, y: 390, w: 600, html: '<b>Your project decides</b><br>structure, names, layers', step: 7 }),
    );
    return canvas(items) + support('Framework capabilities versus project conventions: know which is which.');
  },
};

export const section: Section = {
  id: 'app-anatomy', title: 'Anatomy of an ASP.NET Core App', minutes: 5, slides: [projectStructure, buildingBlocks],
};
