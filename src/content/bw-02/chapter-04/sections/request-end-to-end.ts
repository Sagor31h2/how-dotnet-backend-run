import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, raw, canvas, support } = Diagram;

// [title, sub, app-owned?, caption]
const STAGES: [string, string, boolean, string][] = [
  ['Client', 'curl /api/products/42', true, 'The client sends GET /api/products/42 over HTTP.'],
  ['Kestrel', 'HTTP → HttpContext', false, 'Kestrel accepts the connection and parses the request into an HttpContext.'],
  ['Middleware', 'logging, HTTPS redirect', false, 'The request enters the pipeline: each middleware runs its "before" code.'],
  ['Routing', 'selects GetById', false, 'Routing matches /api/products/{id:int} and selects ProductsController.GetById.'],
  ['Auth', 'when configured', false, 'When configured, authentication identifies the caller; authorization checks the endpoint\'s policy.'],
  ['DI', 'new ProductsController', false, 'A request scope is created; DI builds the controller and injects IProductService.'],
  ['Model binding', 'id = 42', false, 'Model binding converts the route value "42" into int id.'],
  ['Action', 'GetById(42)', true, 'Your action runs: it calls the service.'],
  ['Service', 'await data access', true, 'The service awaits the data source. No thread is held while waiting.'],
  ['Response', '200 + JSON, back out', false, 'The result is serialized to JSON and flows back through middleware and Kestrel.'],
];
const CURL = `$ curl -i http://localhost:5000/api/products/42
[[mark r step=10]]HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"id":42,"name":"Laptop"}[[/mark]]`;
const W = 264, G = 30;
// Snake: stages 1-5 left to right, 6-10 right to left.
const pos = (i: number) => (i < 5 ? { x: i * (W + G), y: 0 } : { x: (9 - i) * (W + G), y: 130 });

const endToEnd: Slide = {
  id: 'request-end-to-end',
  title: 'One request, end to end',
  subtitle: 'GET /api/products/42 through every layer of MyApp.Api.',
  minutes: 3,
  steps: [
    ...STAGES.map(([, , , c]) => c),
    'Most of the path is framework. Your code is the client call, the action and the service.',
  ],
  notes: {
    explain: 'This slide ties Chapters 2, 3 and 4 together. Walk the ten stages slowly; each one is something we covered. Kestrel from Chapter 2, async waiting from Chapter 3, and startup, DI, middleware, routing and binding from this chapter. End on the coloring: the framework does most of the work, and your code sits in a small, well-defined slot.',
    points: [
      'Kestrel turns bytes into an HttpContext; everything after works on that object.',
      'Middleware order from Program.cs decides what runs before routing and auth.',
      'Routing selects; the endpoint executes at the end of the pipeline.',
      'DI creates the controller per request, with its scoped services.',
      'Model binding converts strings from the URL into typed parameters.',
      'await in the service releases the thread while the data source responds (Chapter 3).',
      'The response passes back through middleware "after" code in reverse order, then Kestrel writes the bytes.',
      'Demo (60 s): run curl -i against MyApp.Api and show the logging middleware lines in the console next to the response.',
    ],
    example: 'When a request is slow or fails, this map tells you where to look: a 404 is routing, a 401 is auth, a 400 is binding or validation, a 500 is usually your action or service.',
    clarify: 'Not every request goes through every stage. A short-circuit (static file, auth failure, validation error) returns early, and the response still flows back out through the middleware that already ran.',
    time: '3 min: about 15s per stage, 30s on the coloring and the curl output.',
    transition: 'Let us put the whole MyApp.Api Program.cs on one screen and recap.',
  },
  render: () => {
    const items = STAGES.map(([title, sub, app], i) => node({
      id: `s${i}`, ...pos(i), w: W, h: 104, cls: app ? 'violet' : '', tag: app ? 'your code' : 'framework',
      title, sub, step: i + 1, cur: String(i + 1),
    }));
    STAGES.slice(1).forEach((_, k) => {
      const i = k + 1;
      const [from, to] = i === 5 ? ['s4.b', 's5.t'] : i < 5 ? [`s${i - 1}.r`, `s${i}.l`] : [`s${i - 1}.l`, `s${i}.r`];
      items.push(edge({ id: `e${i}`, from, to, step: i + 1, cls: i === 9 ? 'accent' : '' }), packet({ edge: `e${i}`, step: i + 1 }));
    });
    items.push(
      code({ x: 0, y: 257, w: 760, h: 263, file: 'terminal', lang: 'term', src: CURL, step: 1 }),
      text({ x: 800, y: 270, w: 640, cls: 'caps stack', step: 1, html: STAGES.map(([, , , c], i) => `<p data-cur="${i + 1}">${c}</p>`).join('') + '<p data-cur="11"><b>Framework</b> does most of the work. <b>Your code</b> lives in the action and the services it calls.</p>' }),
    );
    return canvas(items) + support('Kestrel → middleware → routing → auth → DI → binding → your code → response.');
  },
};

const FINAL = `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddScoped<IProductService, ProductService>();
var app = builder.Build();
[[mark l cur=2]]app.Use(async (context, next) => {
    Console.WriteLine($"→ {context.Request.Path}");
    await next();
    Console.WriteLine($"← {context.Response.StatusCode}");
});[[/mark]]
app.UseHttpsRedirection();
app.MapControllers();
app.Run();`;
const SUMMARY: [string, string][] = [
  ['Startup', 'configure, then Build()'],
  ['DI', 'register, then inject'],
  ['Middleware', 'ordered: in, then back out'],
  ['Routing', 'method + path → endpoint'],
  ['Endpoints', 'controllers or Minimal APIs'],
  ['Binding', 'request → typed, valid objects'],
];

const recap: Slide = {
  id: 'inside-recap',
  title: 'Recap: inside MyApp.Api',
  subtitle: 'One Program.cs, six ideas.',
  minutes: 2,
  steps: [
    'The complete MyApp.Api Program.cs.',
    'The custom logging middleware we added.',
    'Six ideas that explain everything inside the app.',
    'Next: Chapter 5.',
  ],
  notes: {
    explain: 'Show the final Program.cs and connect each block to an idea from the chapter. The services block is DI, the Use/Map block is the pipeline, MapControllers wires routing to endpoints. Then read the six rows once and hand off.',
    points: [
      'CreateBuilder: configuration, logging, DI container.',
      'builder.Services: registrations with lifetimes; Build() freezes them.',
      'app.Use and UseHttpsRedirection: the middleware pipeline, in order.',
      'MapControllers: endpoints, selected by routing, executed at the end of the pipeline.',
      'Inside the endpoint: model binding, validation, your code, a result serialized to JSON.',
      'Everything async: request threads go back to the ThreadPool while waiting.',
    ],
    example: 'A new developer joining MyApp.Api should read Program.cs first: it is the map of the whole application.',
    clarify: 'UseRouting is not written here: WebApplication adds routing and endpoint middleware automatically. MyApp.Api registers no authentication, so no auth middleware runs; once you add AddAuthentication, WebApplication adds UseAuthentication and UseAuthorization too. UseHttpsRedirection only helps when the app knows an HTTPS port: behind a TLS-terminating proxy (Chapter 5), the proxy handles HTTPS and the forwarded scheme tells the app.',
    time: '2 min: 40s the code, 60s the summary, 20s hand-off.',
    transition: 'That closes Chapter 4. Chapter 5 picks up from here.',
  },
  render: () => {
    const rows = SUMMARY.map(([k, v], i) => `<div class="row" data-step="3" style="grid-template-columns:160px 1fr;gap:0 16px;font-size:21px;--d:${i * 100}ms"><span class="k">${k}</span><span class="r">${v}</span></div>`).join('');
    return canvas([
      code({ x: 0, y: 0, w: 880, h: 506, file: 'Program.cs', badge: 'MyApp.Api', lang: 'csharp', src: FINAL, step: 1 }),
      raw({ html: `<div class="cmp" style="left:920px;width:520px">${rows}</div>` }),
      text({ x: 920, y: 440, cls: 'pill accent', html: 'Next: Chapter 5', step: 4 }),
    ]) + support('Startup, DI, middleware, routing, endpoints, binding: that is an ASP.NET Core app.');
  },
};

export const section: Section = {
  id: 'request-end-to-end', title: 'Follow One Request End to End', minutes: 5, slides: [endToEnd, recap],
};
