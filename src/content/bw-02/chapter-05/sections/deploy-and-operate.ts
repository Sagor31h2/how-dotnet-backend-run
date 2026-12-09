import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const DEPLOY_CAPS = [
  'The image waits in the registry. The platform pulls it.',
  'The platform starts containers from that one image.',
  'A load balancer spreads incoming traffic across instances.',
  'Every instance connects to the same database.',
  'Need more capacity? Start another instance from the same image.',
  'Generic model: App Service, ECS, Cloud Run or Kubernetes all fit. One instance is fine too.',
];

const deployment: Slide = {
  id: 'deployment-architecture',
  title: 'From image to running service',
  subtitle: 'A platform runs the containers; a load balancer sends them traffic.',
  minutes: 1.5,
  steps: DEPLOY_CAPS,
  notes: {
    explain: 'Deployment means: a platform pulls the image, starts one or more containers with the production configuration, and puts a load balancer in front. Every instance is identical because it comes from the same image. That is what makes scaling out simple: more traffic, more instances.',
    points: [
      'Container platform: anything that runs containers for you. Managed services (Azure App Service, AWS ECS, Google Cloud Run) or an orchestrator such as Kubernetes.',
      'The platform sets environment variables and secrets, maps ports and restarts failed containers.',
      'The load balancer does the reverse proxy jobs from Chapter 2 (TLS termination, routing) plus health-based distribution across instances.',
      'Instances should be stateless: no session data in memory, no files on local disk. Shared state lives in the database or a cache.',
      'Scale out = more instances. Scale up = bigger instances. Many platforms can scale out automatically on CPU or request rate.',
      'Not every app needs several instances or Kubernetes. One container behind a managed load balancer is a perfectly normal production setup.',
    ],
    example: 'A shop API runs 2 instances on weekdays and the platform adds a third during a sale. All three run my-api:1.0 with the same settings.',
    clarify: '"Containers" does not mean "Kubernetes". Kubernetes is one way to run containers, with more power and more operational cost.',
    time: '1.5 min: about 15s per step.',
    transition: 'How does the load balancer know an instance is ready for traffic?',
  },
  render: () => canvas([
    node({ id: 'rg', x: 0, y: 230, w: 250, h: 90, cls: 'violet', title: 'Registry', sub: 'my-api:1.0', step: 1 }),
    node({ id: 'in', x: 530, y: 0, w: 400, h: 56, cls: 'sm', title: 'Internet', step: 3 }),
    node({ id: 'lb', x: 530, y: 96, w: 400, h: 64, title: 'Cloud load balancer', step: 3, cur: '3' }),
    node({ id: 'pf', x: 330, y: 196, w: 800, h: 170, cls: 'region', sub: 'container platform', step: 1 }),
    ...[0, 1].map((i) => node({ id: `a${i}`, x: 380 + i * 250, y: 250, w: 220, h: 84, title: `API #${i + 1}`, sub: 'my-api:1.0', step: 2, d: i * 150, cur: '2' })),
    node({ id: 'a2', x: 880, y: 250, w: 220, h: 84, cls: 'dashed', title: 'API #3', sub: 'scaled out', step: 5, cur: '5' }),
    node({ id: 'db', x: 530, y: 420, w: 400, h: 64, title: 'Database', step: 4, cur: '4' }),
    edge({ from: 'rg.r', to: 'pf.l', step: 1, label: 'pull', cls: 'accent' }),
    edge({ id: 'i', from: 'in.b', to: 'lb.t', step: 3 }), packet({ edge: 'i', step: 3 }),
    ...[0, 1, 2].map((i) => edge({ id: `l${i}`, from: 'lb.b', to: `a${i}.t`, step: i === 2 ? 5 : 3, cls: i === 2 ? 'dashed' : 'accent' })),
    packet({ edge: 'l0', step: 3, d: 300 }), packet({ edge: 'l1', step: 3, d: 900 }),
    ...[0, 1, 2].map((i) => edge({ from: `a${i}.b`, to: 'db.t', step: i === 2 ? 5 : 4, cls: i === 2 ? 'dashed' : '' })),
    text({ x: 1170, y: 40, w: 270, cls: 'caps stack', html: DEPLOY_CAPS.map((c, i) => `<p data-cur="${i + 1}">${c}</p>`).join('') }),
  ]) + support('Same image, several identical instances, traffic spread by a load balancer.'),
};

const HEALTH = `var builder = WebApplication.CreateBuilder(args);
[[mark a cur=1]]builder.Services.AddHealthChecks();[[/mark]]
var app = builder.Build();
[[mark m cur=1-2]]app.MapHealthChecks("/health");[[/mark]]
app.Run();`;
const RESP = `HTTP/1.1 200 OK
Content-Type: text/plain

Healthy`;
const PROBES: [string, string, string][] = [
  ['Liveness', 'is the process alive?', 'fails → restart it'],
  ['Readiness', 'ready for traffic?', 'fails → stop routing to it'],
  ['Dependencies', 'DB, cache, APIs reachable?', 'custom checks you add'],
];

const healthChecks: Slide = {
  id: 'health-checks',
  title: 'Health checks',
  subtitle: 'A running container is not the same as a working application.',
  minutes: 1.5,
  steps: [
    'Two lines add a health endpoint to MyApp.Api.',
    'It answers 200 Healthy, or 503 Unhealthy when a check fails.',
    'Liveness: is the process alive? If not, the platform restarts it.',
    'Readiness: can it take traffic yet? If not, the load balancer skips it.',
    'Dependency health: checks you add for the database and other services.',
    'A basic check only proves the app answers HTTP.',
  ],
  notes: {
    explain: 'A container can be running while the app inside is still starting, stuck, or unable to reach its database. Health checks give the platform an HTTP endpoint to ask. AddHealthChecks registers the service, MapHealthChecks exposes the endpoint. The platform and the load balancer call it regularly and act on the answer.',
    points: [
      'Default response: plain text Healthy, Degraded or Unhealthy. Status 200 for Healthy and Degraded, 503 for Unhealthy.',
      'With no checks registered, the endpoint reports Healthy whenever the app can answer HTTP.',
      'Add checks with AddCheck or community packages (database, Redis, HTTP dependencies).',
      'Liveness (Kubernetes term): failure means restart the container. Keep it cheap and independent of dependencies, or a database outage restarts every instance.',
      'Readiness: failure means remove the instance from the load balancer until it recovers. This is where dependency checks belong.',
      'ASP.NET Core supports separate endpoints with tags and a Predicate, for example /health/live and /health/ready.',
      'Demo (30 s): curl localhost:8080/health against the MyApp.Api container.',
    ],
    example: 'At startup MyApp.Api warms a cache for 20 seconds. Without readiness, the load balancer sends traffic immediately and users get errors. With readiness, traffic starts only when the check passes.',
    clarify: 'Healthy does not mean correct. A health check that returns 200 says nothing about whether checkout works. It is one signal, not a test suite.',
    time: '1.5 min: 25s the code, 50s liveness and readiness, 15s the caution.',
    transition: 'Health checks answer "is it up?". To answer "what is it doing?" we need observability.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 720, h: 256, file: 'Program.cs', lang: 'csharp', src: HEALTH, step: 1 }),
    code({ x: 0, y: 280, w: 720, h: 230, file: 'curl localhost:8080/health', lang: 'http', src: RESP, step: 2 }),
    ...PROBES.map(([t, q, a], i) => node({ x: 780, y: i * 124, w: 660, h: 108, cls: 'panel', step: i + 3, cur: String(i + 3), html: `<b>${t} · <span style="font-weight:400;color:var(--muted)">${q}</span></b><div class="row"><code>then</code>${a}</div>` })),
    node({ x: 780, y: 400, w: 660, h: 110, cls: 'notice', step: 6, html: '<b>Healthy ≠ correct</b><span class="sub">A basic check does not prove dependencies or business functions work.</span>' }),
  ]) + support('Liveness decides restarts, readiness decides traffic. Both need an honest endpoint.'),
};

const LOGS = [['info', 'Request received'], ['warn', 'Payment retry 2 of 3'], ['fail', 'Database connection error'], ['crit', 'Unhandled exception']];
const METRICS = [['req/s', '1 240'], ['p95', '180 ms'], ['errors', '0.4 %'], ['CPU', '62 %']];
const SPANS: [string, number, number, string][] = [['API gateway', 0, 1160, '2.0 s'], ['Orders API', 60, 1040, '1.8 s'], ['Payment service', 200, 760, '1.3 s'], ['Database', 260, 220, '0.4 s']];

const observability: Slide = {
  id: 'logs-metrics-traces',
  title: 'Logs, metrics and traces',
  subtitle: 'Three views of the same system. Each answers a different question.',
  minutes: 2,
  steps: [
    'Logs: individual events, with details. What happened?',
    'Metrics: numbers over time. How much, how fast, how often?',
    'Traces: one request followed across services. Where did the time go?',
    'One trace: a request through gateway, orders, payment and database.',
    'The payment span is the slow one. Now read its logs.',
  ],
  notes: {
    explain: 'Logs, metrics and traces are complementary. Metrics are cheap aggregate numbers: good for dashboards and alerts. Traces follow a single request across services and show where time is spent. Logs carry the detailed story of individual events. Typical flow: a metric alerts, a trace locates, logs explain.',
    points: [
      'Logs in .NET: ILogger with levels (Trace to Critical) and structured properties. In production they are shipped to a central store, not read from one console.',
      'Metrics: ASP.NET Core emits built-in metrics such as http.server.request.duration from the Microsoft.AspNetCore.Hosting meter. The runtime reports CPU, GC and thread-pool metrics.',
      'Traces: .NET uses System.Diagnostics.Activity. Each service creates spans that share one trace id, propagated in HTTP headers (W3C traceparent).',
      'OpenTelemetry is the vendor-neutral standard for collecting all three and exporting them to any backend (Prometheus, Grafana, Jaeger, Azure Monitor, Datadog…).',
      'Health checks (previous slide) feed the platform; telemetry feeds the people operating the system.',
      'Demo (optional, 30 s): show the console logs of the MyApp.Api container while calling it, pointing out level, category and message.',
    ],
    example: 'Alert: p95 latency jumped from 180 ms to 2 s (metric). A slow trace shows the payment service taking 1.3 s of the 2.0 s (trace). Its logs show retries against an unavailable provider (logs).',
    clarify: 'More logs is not more observability. Without metrics you cannot see trends, and without traces you cannot connect events across services.',
    time: '2 min: 25s each signal, 45s the trace walk-through.',
    transition: 'We now have every piece. Let us put the whole journey on one screen.',
  },
  render: () => {
    const panel = (t: string, rows: string[][], x: number, step: number) => node({ x, y: 0, w: 460, h: 230, cls: 'panel', step, cur: String(step), html: `<b>${t}</b>` + rows.map(([k, v]) => `<div class="row"><code>${k}</code>${v}</div>`).join('') });
    const items = [
      panel('Logs · events', LOGS, 0, 1),
      panel('Metrics · numbers', METRICS, 490, 2),
      node({ x: 980, y: 0, w: 460, h: 230, cls: 'panel', step: 3, cur: '3', html: '<b>Traces · journeys</b><div class="row"><code>trace</code>4bf92f… one request</div><div class="row"><code>spans</code>one per operation</div><div class="row"><code>links</code>parent → child</div>' }),
      text({ x: 0, y: 262, cls: 'lane', html: 'trace 4bf92f…', step: 4 }),
    ];
    SPANS.forEach(([name, x0, w, ms], i) => {
      items.push(
        text({ x: 0, y: 306 + i * 54, w: 250, html: name, step: 4, d: i * 150 }),
        node({ x: 260 + x0, y: 300 + i * 54, w: w, h: 42, cls: i === 2 ? 'sm violet' : 'sm', step: 4, d: i * 150, cur: i === 2 ? '5' : null, html: `<span class="sub">${ms}</span>` }),
      );
    });
    return canvas(items) + support('Metrics alert, traces locate, logs explain. You need all three.');
  },
};

export const section: Section = {
  id: 'deploy-and-operate', title: 'Deployment, Health Checks and Observability', minutes: 5, slides: [deployment, healthChecks, observability],
};
