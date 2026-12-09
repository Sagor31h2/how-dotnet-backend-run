import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, button, packet, canvas, support } = Diagram;

const PROGRAM = `[[mark cb cur=2]]var builder = WebApplication.CreateBuilder(args);[[/mark]]

// Register services
[[mark rs cur=3]]builder.Services.AddControllers();
builder.Services.AddScoped<IProductService, ProductService>();[[/mark]]

[[mark bd cur=4]]var app = builder.Build();[[/mark]]

// Configure the HTTP pipeline
[[mark mc cur=5]]app.MapControllers();[[/mark]]

[[mark rn cur=6]]app.Run();[[/mark]]`;
const PHASES = [
  ['Create the builder', 'config · logging · host'],
  ['Register services', 'what can be created'],
  ['Build the app', 'service provider + app'],
  ['Configure the pipeline', 'how requests flow'],
  ['Run', 'start host · listen'],
];

const startupSteps: Slide = {
  id: 'startup-steps',
  title: 'What happens when Program.cs runs',
  subtitle: 'Five phases, in order, before the first request.',
  minutes: 1.5,
  steps: [
    'The whole Program.cs of MyApp.Api.',
    'CreateBuilder: the builder with configuration, logging and hosting.',
    'Register services on builder.Services: what the app can create.',
    'Build: registrations become a service provider; the app is created.',
    'Configure the pipeline on app: MapControllers adds the controller endpoints.',
    'Run: the host starts, Kestrel listens, requests begin to flow.',
    'Before Build: registration. After Build: pipeline configuration.',
  ],
  notes: {
    explain: 'Program.cs has two halves around builder.Build(). Above it you describe what services exist: registration. Below it you describe how requests flow: pipeline configuration. Build is the hinge that turns the list of registrations into a working service provider. Run starts serving.',
    points: [
      'CreateBuilder reads configuration, sets up logging and the host, and exposes builder.Services.',
      'AddControllers registers the MVC services controllers need. AddScoped registers our own service.',
      'Registration is a list of recipes. Nothing is created yet.',
      'After Build, builder.Services is read-only. Registering a service after Build throws.',
      'MapControllers adds an endpoint for every controller action to routing.',
      'app.Run() blocks until shutdown; Chapter 2 showed this is when Kestrel binds its ports.',
      'Startup runs once per process. Request processing runs once per request. Keep the two apart.',
      'Demo step 1 (60 s): this exact Program.cs, dotnet run, show "Now listening on".',
    ],
    example: 'Common bug: calling builder.Services.AddScoped<...>() after var app = builder.Build(). It compiles, and throws at startup because the collection is read-only.',
    clarify: 'Registration does not create instances. The container creates them later, when something asks: that is service resolution.',
    time: '1.5 min: 15s per phase, 15s on the two halves.',
    transition: 'Zoom into the first line. CreateBuilder does more than it looks.',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 880, h: 506, file: 'Program.cs', badge: 'MyApp.Api', lang: 'csharp', src: PROGRAM, step: 1 })];
    PHASES.forEach(([title, sub], i) => items.push(node({ x: 920, y: i * 80, w: 520, h: 66, cls: 'band sm', title, sub, step: i + 2, cur: String(i + 2) })));
    items.push(node({ x: 920, y: 410, w: 520, h: 100, cls: 'notice', step: 7, html: '<b>Build is the hinge</b><span class="sub">Above: register services. Below: configure the pipeline.</span>' }));
    return canvas(items) + support('Startup runs once. Request processing runs for every request.');
  },
};

const SOURCES = [
  ['Command-line arguments', '--urls, --environment'],
  ['Environment variables', 'ConnectionStrings__Db'],
  ['User secrets', 'Development only'],
  ['appsettings.{Env}.json', 'per environment'],
  ['appsettings.json', 'base settings'],
];
const OTHER = [
  ['Environment', 'from ASPNETCORE_ENVIRONMENT'],
  ['Logging and host', 'console logging · Kestrel as server'],
  ['builder.Services', 'the service collection you add to'],
];

const createBuilder: Slide = {
  id: 'create-builder',
  title: 'Inside CreateBuilder',
  subtitle: 'One line sets up configuration, logging, hosting and services.',
  minutes: 1,
  steps: [
    'One line.',
    'It loads configuration from several sources.',
    'Later sources override earlier ones: the command line wins.',
    'The environment name selects appsettings.{Environment}.json.',
    'Logging and the hosting infrastructure are set up, with Kestrel as the server.',
    'builder.Services: the collection we register into next.',
  ],
  notes: {
    explain: 'CreateBuilder builds a default configuration from several sources, stacked so that later sources override earlier ones. It also reads the environment name, sets up logging and the host, and gives you the service collection.',
    points: [
      'Default order, lowest to highest: appsettings.json, appsettings.{Environment}.json, user secrets (Development only), environment variables, command-line arguments.',
      'The same key in two sources: the higher source wins. ConnectionStrings__Db as an environment variable overrides ConnectionStrings:Db in appsettings.json (double underscore means colon).',
      'ASPNETCORE_ENVIRONMENT sets the environment; Production is the default when it is not set. (DOTNET_ENVIRONMENT also works and wins if both are set, but for web apps set only ASPNETCORE_ENVIRONMENT.)',
      'Logging: console and debug providers by default, levels from the Logging section of configuration.',
      'Hosting: the generic host, application lifetime, and Kestrel as the default server.',
      'This is why containers and Kubernetes configure .NET apps with environment variables: they override the files.',
    ],
    example: 'appsettings.json has "Logging:LogLevel:Default": "Information". Running dotnet run --Logging:LogLevel:Default=Debug overrides it for that run only.',
    clarify: 'The sources do not have equal weight, and the files are not the only source. A value "in appsettings.json" may be overridden in production by an environment variable.',
    time: '1 min: 30s sources and priority, 30s the rest.',
    transition: 'Next line: registering services. What is the container they go into?',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 1440, h: 116, file: 'Program.cs', lang: 'csharp', src: 'var builder = WebApplication.CreateBuilder(args);', step: 1 })];
    SOURCES.forEach(([title, sub], i) => items.push(node({ x: 60, y: 150 + i * 70, w: 640, h: 60, cls: 'band sm', title, sub, step: 2, d: (4 - i) * 150, cur: i === 0 ? '3' : i === 3 ? '4' : null })));
    items.push(
      edge({ from: [30, 490], to: [30, 150], step: 3, cls: 'accent' }),
      text({ x: 0, y: 120, w: 300, cls: 'lane', html: 'higher wins ↑', step: 3 }),
    );
    OTHER.forEach(([title, sub], i) => items.push(node({ x: 760, y: 150 + i * 120, w: 680, h: 100, cls: 'left', title, sub, step: i + 4, cur: String(i + 4) })));
    return canvas(items) + support('Configuration is layered: later sources override earlier ones.');
  },
};

// [lifetime, behavior, request 1 ids, request 2 ids]
const LIFE = [
  ['Transient', 'new instance each time it is requested', ['T1', 'T2'], ['T3', 'T4']],
  ['Scoped', 'one instance per scope (per request in ASP.NET Core)', ['S1', 'S1'], ['S2', 'S2']],
  ['Singleton', 'one instance for the app\'s service provider', ['X1', 'X1'], ['X1', 'X1']],
] as const;

const lifetimes: Slide = {
  id: 'service-lifetimes',
  title: 'Service lifetimes',
  subtitle: 'How long an instance lives, and who shares it.',
  minutes: 1.5,
  steps: [
    'Two requests; each asks the container for the same service twice.',
    'Transient: a new instance every time it is requested.',
    'Scoped: one instance per scope, shared within it.',
    'Singleton: one instance for the whole application.',
    'ASP.NET Core creates a scope for each request, so scoped usually means per request.',
    'Never inject a scoped service into a singleton.',
  ],
  notes: {
    explain: 'Registration also says how long instances live. Transient: a new object every time someone asks. Scoped: one object per scope, and ASP.NET Core opens a scope per HTTP request. Singleton: one object for the lifetime of the app\'s service provider. Read the instance labels: same label means same object.',
    points: [
      'AddTransient: lightweight, stateless helpers.',
      'AddScoped: per-request work, such as an EF Core DbContext or our ProductService.',
      'AddSingleton: shared, thread-safe things: caches, configuration wrappers, HttpClient factories.',
      'Scoped is defined by the scope, not by HTTP. Background services create scopes explicitly with IServiceScopeFactory.',
      'Captive dependency: a singleton holding a scoped service keeps it alive forever and shares it across requests. In Development, scope validation throws when this happens.',
      'Singletons are shared by concurrent requests (Chapter 3): they must be thread-safe.',
    ],
    example: 'A DbContext is registered scoped: each request gets its own, so two concurrent requests never share change tracking.',
    clarify: '"Scoped = per request" is a shortcut that holds inside ASP.NET Core request handling. Outside a request there is no scope until code creates one.',
    time: '1.5 min: 20s per lifetime, 30s on scopes and the captive dependency.',
    transition: 'How does a controller actually receive one of these services?',
  },
  render: () => {
    const items = [
      text({ x: 620, y: 0, w: 390, cls: 'lane', html: 'Request 1 · scope 1', step: 1 }),
      text({ x: 1050, y: 0, w: 390, cls: 'lane', html: 'Request 2 · scope 2', step: 1 }),
    ];
    LIFE.forEach(([title, sub, r1, r2], i) => {
      const y = 50 + i * 140, step = i + 2;
      items.push(node({ x: 0, y, w: 580, h: 116, cls: 'left', title, sub, step: 1, cur: String(step) }));
      [[620, r1], [1050, r2]].forEach(([x, ids]) => {
        items.push(node({ x: x as number, y, w: 390, h: 116, cls: 'region', step: 1 }));
        (ids as readonly string[]).forEach((id, k) => items.push(node({ x: (x as number) + 20 + k * 180, y: y + 30, w: 160, h: 56, cls: 'mono', title: id, step, d: k * 200 + ((x as number) > 900 ? 400 : 0) })));
      });
    });
    return canvas(items) + support(
      { html: 'Same label, same object. <b>Scope</b> defines the lifetime of a scoped service.', until: 5 },
      { html: 'ASP.NET Core creates <b>one scope per request</b>: scoped usually means per request.', step: 5, until: 6 },
      { html: 'A singleton must not capture a scoped service: Development scope validation throws.', step: 6 },
    );
  },
};

const SERVICE = `[[mark if cur=1]]public interface IProductService
{
    Task<Product?> GetByIdAsync(int id);
}[[/mark]]
[[mark im cur=2]]public class ProductService(AppDbContext db) : IProductService
{
    public async Task<Product?> GetByIdAsync(int id) =>
        await db.Products.FindAsync(id);
}[[/mark]]`;
const CONTROLLER = `[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public ProductsController([[mark ct cur=3,7]]IProductService productService[[/mark]])
    {
        _productService = productService;
    }
}`;
const tabSteps = ['svc', 'svc', 'svc', 'ctl', 'ctl', 'ctl', 'ctl', 'ctl', 'ctl'];

const injection: Slide = {
  id: 'constructor-injection',
  title: 'Constructor injection',
  subtitle: 'The controller asks for an interface; the container supplies an object.',
  minutes: 2,
  steps: [
    'The contract: IProductService.',
    'The implementation: ProductService.',
    'The controller declares what it needs in its constructor.',
    'A request arrives; routing picks ProductsController.',
    'The container: to build the controller it needs IProductService, registered as ProductService.',
    'It creates ProductService in this request\'s scope.',
    'It passes the instance to the controller\'s constructor.',
    'The controller never calls new ProductService(): registration decides.',
  ],
  notes: {
    explain: 'Dependency injection in one picture. ProductsController says "I need an IProductService" in its constructor and nothing more. When a request needs the controller, the container looks at the constructor, finds the registration for IProductService, creates a ProductService in the request scope, and passes it in. That is service resolution: it happens per request, long after registration.',
    points: [
      'Registration (startup): AddScoped<IProductService, ProductService>(). Resolution (request time): the container builds the object graph.',
      'The container resolves dependencies recursively: if ProductService itself needed a DbContext, that would be created first.',
      'Controllers are created per request by default, so a scoped dependency is fine.',
      'Depending on the interface lets tests pass a fake, and lets you swap implementations by changing one registration line.',
      'Missing registration: the request fails with "Unable to resolve service for type IProductService".',
      'ProductService itself receives AppDbContext through its (primary) constructor; EF Core registers it with AddDbContext, left out of Program.cs here for space.',
      'Demo step 2 and 3 (90 s): add the interface, the service and the controller; hit the endpoint; then comment out the AddScoped line and show the error.',
    ],
    example: 'Swap ProductService for a CachedProductService by changing the registration; ProductsController does not change.',
    clarify: 'DI is not a service locator. The class does not ask the container for things at run time; it declares them and receives them.',
    time: '2 min: 40s the code, 60s the resolution animation, 20s why.',
    transition: 'The controller has its service. But before any controller runs, every request passes through the middleware pipeline.',
  },
  onStep: (el, step, setView) => setView(el, 'tab', tabSteps[step]),
  render: () => canvas([
    button({ x: 0, y: 0, w: 200, h: 48, label: 'Service', set: 'tab:svc', cls: 'tab', step: 1 }),
    button({ x: 216, y: 0, w: 200, h: 48, label: 'Controller', set: 'tab:ctl', cls: 'tab', step: 1 }),
    code({
      x: 0, y: 56, w: 880, h: 464, step: 1,
      variants: [
        { show: 'tab:svc', file: 'Services/ProductService.cs', lang: 'csharp', src: SERVICE },
        { show: 'tab:ctl', file: 'Controllers/ProductsController.cs', lang: 'csharp', src: CONTROLLER },
      ],
    }),
    node({ id: 'rq', x: 960, y: 0, w: 440, h: 72, cls: 'mono', title: 'GET /api/products/42', step: 4 }),
    node({ id: 'ct', x: 960, y: 140, w: 440, h: 100, cls: 'violet', title: 'Service container', sub: 'IProductService → ProductService', step: 4, cur: '5' }),
    node({ id: 'ps', x: 960, y: 300, w: 440, h: 80, cls: 'mono', title: 'new ProductService', step: 6, cur: '6' }),
    node({ id: 'pc', x: 960, y: 430, w: 440, h: 80, title: 'ProductsController', sub: 'ready to run', step: 7, cur: '7' }),
    edge({ id: 'e1', from: 'rq.b', to: 'ct.t', step: 4 }), packet({ edge: 'e1', step: 4 }),
    edge({ id: 'e2', from: 'ps.l', via: [[930, 340], [930, 470]], to: 'pc.l', step: 7, cls: 'accent' }), packet({ edge: 'e2', step: 7 }),
    edge({ id: 'e3', from: 'ct.b', to: 'ps.t', step: 6 }),
  ]) + support(
    { html: 'Register at startup. <b>Resolve</b> per request.', until: 8 },
    { html: 'Depend on the interface; the registration chooses the class.', step: 8 },
  ),
};

export const section: Section = {
  id: 'startup-and-di', title: 'Application Startup and Dependency Injection', minutes: 6, slides: [startupSteps, createBuilder, lifetimes, injection],
};
