import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const NOT_THIS = '<b>Kestrel is a server, not…</b><div class="row"><code>controller</code>it does not hold your endpoints</div><div class="row"><code>middleware</code>it runs before the pipeline</div><div class="row"><code>framework</code>ASP.NET Core is the framework</div>';
const SERVERS = '<b>Servers ASP.NET Core can use</b><div class="row"><code>Kestrel</code>default · cross-platform</div><div class="row"><code>IIS HTTP</code>IIS in-process hosting</div><div class="row"><code>HTTP.sys</code>Windows only</div>';

const whatIsKestrel: Slide = {
  id: 'what-is-kestrel',
  title: 'What is Kestrel?',
  subtitle: 'ASP.NET Core\'s built-in, cross-platform web server.',
  minutes: 2,
  steps: [
    'HTTP connections arrive at the machine.',
    'Kestrel owns the listening socket and parses HTTP/1.1, HTTP/2 and (opt-in) HTTP/3.',
    'For each request Kestrel builds an HttpContext and hands it to the app.',
    'The middleware pipeline runs in order: errors, auth, routing.',
    'Your endpoints produce the response.',
    'Follow one request from the socket to an endpoint.',
    'Kestrel is a server: not a controller, not middleware, not the framework.',
    'Kestrel is the default. IIS in-process and HTTP.sys are other servers.',
  ],
  notes: {
    explain: 'Kestrel is the web server that ships with ASP.NET Core. It runs inside your app process: there is no separate "Kestrel service" to install. It listens on sockets, speaks HTTP, and turns each request into an HttpContext. From there ASP.NET Core takes over: middleware, routing, your endpoint. Build the stack bottom-up, then run one request through it.',
    points: [
      'Kestrel is configured by default in the ASP.NET Core project templates and is cross-platform: Linux, Windows, macOS (macOS for development, not production).',
      'Kestrel supports HTTP/1.1 and HTTP/2. HTTP/3 needs MsQuic (Windows 11 / Server 2022 or Linux with libmsquic) and is not enabled by default.',
      'HttpContext is the hand-off object: Request (method, path, headers, body stream) and Response (status, headers, body stream).',
      'Middleware is ASP.NET Core, not Kestrel: UseExceptionHandler, UseAuthentication, UseRouting are framework components.',
      'Kestrel can face the internet directly or sit behind a reverse proxy. Both are supported; section 3 explains why proxies are common.',
      'IIS in-process hosting replaces Kestrel with the IIS HTTP Server inside w3wp.exe. HTTP.sys is a Windows-only server built on the kernel driver.',
      'Analogy: Kestrel is the receptionist at the front door. It greets visitors and hands them a visitor badge (HttpContext). It does not do the meeting; the people inside do.',
    ],
    example: 'A Docker container running dotnet MyApp.Api.dll: the only process in the container is your app, and Kestrel is inside it, listening on port 8080.',
    clarify: 'People say "we deploy to Kestrel" as if it were a platform. Kestrel is a library your app loads; you deploy your app. And ASP.NET Core is not Kestrel: the same pipeline runs on IIS in-process without Kestrel.',
    time: '2 min: 1 min building the stack, 20s the request, 40s what Kestrel is not and the other servers.',
    transition: 'Where is Kestrel in our code? Look at the smallest ASP.NET Core app.',
  },
  render: () => canvas([
    node({ id: 'app', x: 0, y: 0, w: 720, h: 96, cls: 'band violet', title: 'ASP.NET Core app', sub: 'your endpoints', step: 5, cur: '5' }),
    node({ id: 'mw', x: 0, y: 136, w: 720, h: 96, cls: 'band violet', title: 'ASP.NET Core middleware', sub: 'errors → routing → auth', step: 4, cur: '4' }),
    node({ id: 'k', x: 0, y: 290, w: 720, h: 96, cls: 'band', title: 'Kestrel', sub: 'sockets · HTTP/1.1 · HTTP/2 · HTTP/3', step: 2, cur: '2-3,7' }),
    node({ id: 'in', x: 0, y: 426, w: 720, h: 80, cls: 'band os', title: 'Incoming HTTP connections', sub: 'port 5000 · 8080 · 443', step: 1 }),
    edge({ id: 'e1', from: 'in.t', to: 'k.b', step: 2 }),
    edge({ id: 'e2', from: 'k.t', to: 'mw.b', step: 3, label: 'HttpContext', ly: 0, cls: 'accent' }),
    edge({ id: 'e3', from: 'mw.t', to: 'app.b', step: 5 }),
    packet({ edge: 'e1', step: 6 }),
    packet({ edge: 'e2', step: 6, d: 500 }),
    packet({ edge: 'e3', step: 6, d: 1000 }),
    edge({ from: [744, 0], via: [[768, 0], [768, 232]], to: [744, 232], head: false, cls: 'accent', step: 7 }),
    text({ x: 784, y: 96, w: 160, html: '<b class="accent">framework</b>', step: 7 }),
    edge({ from: [744, 290], via: [[768, 290], [768, 386]], to: [744, 386], head: false, step: 7 }),
    text({ x: 784, y: 322, w: 160, html: '<b>server</b>', step: 7 }),
    node({ x: 920, y: 0, w: 520, h: 232, cls: 'panel', step: 7, html: NOT_THIS }),
    node({ x: 920, y: 274, w: 520, h: 232, cls: 'panel', step: 8, html: SERVERS }),
  ]) + support(
    { html: 'Kestrel accepts connections and speaks HTTP. ASP.NET Core decides what to do with each request.', until: 8 },
    { html: 'Kestrel is the default server for typical apps. Hosting setups can swap it out.', step: 8 },
  ),
};

const PROGRAM = `var builder = [[mark cb cur=2]]WebApplication.CreateBuilder(args)[[/mark]];

var app = [[mark bd cur=3]]builder.Build()[[/mark]];

[[mark mg cur=4,7]]app.MapGet("/hello", () => "Hello from ASP.NET Core!")[[/mark]];

[[mark rn cur=5-6]]app.Run()[[/mark]];`;

const RUN = '$ dotnet run\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:5000';
const CURL = '$ curl http://localhost:5000/hello\nHello from ASP.NET Core!';
const STARTUP = [
  ['CreateBuilder', 'config · logging · DI · Kestrel'],
  ['Build', 'the app: host + empty pipeline'],
  ['MapGet', 'endpoint for GET /hello'],
  ['Run', 'start host · Kestrel binds · wait'],
];

const kestrelInCode: Slide = {
  id: 'kestrel-in-code',
  title: 'Where is Kestrel in Program.cs?',
  subtitle: 'Four lines, and the server arrives with the builder.',
  minutes: 2,
  steps: [
    'The smallest ASP.NET Core app.',
    'CreateBuilder sets up configuration, logging, DI and registers Kestrel.',
    'Build creates the app: the host and an empty pipeline.',
    'MapGet adds an endpoint for GET /hello.',
    'Run starts the host: Kestrel binds its ports and waits.',
    'dotnet run: the log says where Kestrel is listening.',
    'A request to /hello reaches the endpoint.',
    'No line says "Kestrel": it is the default server.',
  ],
  notes: {
    explain: 'Walk the four lines and say what each does at startup. The important moment is Run: that is when Kestrel binds the port and the process stops "starting" and starts "serving". Then prove it with the terminal: dotnet run, then curl.',
    points: [
      'WebApplication.CreateBuilder reads configuration (appsettings.json, environment variables, command line), sets up logging and DI, and configures Kestrel as the server.',
      'builder.Build() creates the WebApplication. Middleware and endpoints are added to it after this line.',
      'MapGet registers a route: GET requests to /hello run the lambda, and the string is written as text/plain.',
      'app.Run() starts the host and blocks until shutdown. Kestrel binds and logs "Now listening on".',
      'Port: with no configuration Kestrel binds http://localhost:5000. Templates add launchSettings.json with their own ports; official container images listen on 8080 via ASPNETCORE_HTTP_PORTS.',
      'Configure Kestrel without code: ASPNETCORE_URLS, the --urls argument or the Kestrel section in appsettings.json. In code: builder.WebHost.ConfigureKestrel(...).',
      'Demo (about 60 s): dotnet new web -o Hello, dotnet run, then curl the URL it prints.',
    ],
    example: 'A teammate says "the app starts but I get connection refused". First question: what does the "Now listening on" line say? localhost inside a container is not reachable from the host.',
    clarify: 'dotnet run is a development command: it builds and then runs. In production you run the published output, for example dotnet MyApp.Api.dll or the apphost executable. Kestrel starts the same way in both.',
    time: '2 min: 1 min the four lines, 40s terminal, 20s defaults.',
    transition: 'Our app is listening. In production, is it really the first thing a request from the internet meets?',
  },
  render: () => {
    const items = [
      code({ x: 0, y: 0, w: 800, h: 330, file: 'Program.cs', lang: 'csharp', src: PROGRAM, step: 1 }),
      code({ x: 0, y: 350, w: 800, h: 170, file: 'terminal', badge: 'example port', lang: 'term', cls: 'term', src: RUN, step: 6 }),
      code({ x: 860, y: 350, w: 580, h: 170, file: 'second terminal', lang: 'term', cls: 'term', src: CURL, step: 7 }),
    ];
    STARTUP.forEach(([title, sub], i) => {
      items.push(node({ x: 860, y: i * 82, w: 580, h: 68, cls: 'band', title, sub, step: i + 2, cur: String(i + 2) }));
    });
    return canvas(items) + support(
      { html: '<b>app.Run()</b> is the moment Kestrel binds the port and starts serving.', until: 8 },
      { html: 'No line names Kestrel: it is the default. Configure it with URLs, appsettings or ConfigureKestrel.', step: 8 },
    );
  },
};

export const section: Section = {
  id: 'meet-kestrel', title: 'Meet Kestrel', minutes: 4, slides: [whatIsKestrel, kestrelInCode],
};
