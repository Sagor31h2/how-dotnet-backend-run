import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const JOBS = [
  ['TLS termination', 'HTTPS ends here · one place for certificates'],
  ['Request routing', 'by host or path: /api, /static, other apps'],
  ['Load balancing', 'spread requests · health checks'],
  ['Edge protection', 'limits, slow clients, buffering'],
];

const whyProxy: Slide = {
  id: 'why-reverse-proxy',
  title: 'Why put something in front of Kestrel?',
  subtitle: 'A public-facing layer takes jobs the app should not own.',
  minutes: 1.5,
  steps: [
    'A client on the internet.',
    'A reverse proxy is the public entry point: the only address the internet sees.',
    'Kestrel and the app sit on a private network, not directly exposed.',
    'TLS termination: HTTPS ends at the proxy.',
    'Request routing by host name or path.',
    'Load balancing across instances, with health checks.',
    'Edge protection: connection limits, slow clients, request size.',
    'Optional: Kestrel is a supported edge server and can face the internet itself.',
  ],
  notes: {
    explain: 'A reverse proxy is a server that accepts requests on behalf of other servers and forwards them. Clients only ever talk to the proxy. Put it on the slide as a layer between the internet and the app, then list the jobs it takes over, one per press. Finish by saying it is a choice, not a rule.',
    points: [
      'Reverse proxy: sits in front of servers and forwards client requests to them. (A forward proxy sits in front of clients; not today\'s topic.)',
      'TLS termination: the proxy holds the certificates and decrypts HTTPS. Traffic to the app may be plain HTTP on a private network, or re-encrypted if policy requires it.',
      'Routing: api.example.com to one app, example.com/static to a file store, /admin to another service. One public address, many backends.',
      'Load balancing and health checks: next slide.',
      'Edge protection: the proxy absorbs slow or abusive clients, enforces size and rate limits, and keeps connection storms away from the app.',
      'Not exposing the app: only the proxy has a public IP. The app port is reachable only from the proxy.',
      'Kestrel is supported as an internet-facing server. Many deployments put a proxy in front anyway because the platform provides one (Kubernetes ingress, cloud load balancer, App Service front ends).',
      'Ask the room: "Who here has edited an Nginx config or an ingress rule?" Those people already run reverse proxies.',
    ],
    example: 'A company runs three services behind one domain: shop.example.com/api goes to the .NET API, /images to object storage, everything else to the frontend. One proxy, one certificate, three backends.',
    clarify: 'A reverse proxy is not a firewall and not a CDN, although products often combine features. And it is not mandatory: an internal service or a simple VM can run Kestrel on port 443 directly.',
    time: '1.5 min: 30s the three boxes, 45s the four jobs, 15s optional.',
    transition: 'One of those jobs needs its own picture: spreading traffic across several copies of the app.',
  },
  render: () => {
    const items = [
      text({ x: 0, y: 0, cls: 'lane', html: 'Internet', step: 1 }),
      node({ id: 'cl', x: 0, y: 110, w: 220, h: 100, title: 'Client', sub: 'browser · mobile', step: 1 }),
      node({ id: 'px', x: 400, y: 90, w: 320, h: 140, cls: 'hub', title: 'Reverse proxy', sub: 'public address', step: 2, cur: '2,4-7' }),
      edge({ id: 'in', from: 'cl.r', to: 'px.l', step: 2 }),
      packet({ edge: 'in', step: 2 }),
      node({ x: 900, y: 40, w: 540, h: 240, cls: 'region', sub: 'private network', step: 3 }),
      node({ id: 'app', x: 960, y: 110, w: 420, h: 100, title: 'Kestrel + app', sub: 'not reachable from outside', step: 3 }),
      edge({ id: 'fw', from: 'px.r', to: 'app.l', step: 3, label: 'forward' }),
      packet({ edge: 'fw', step: 3 }),
      text({ x: 250, y: 70, cls: 'pill accent', html: 'HTTPS', step: 4 }),
      text({ x: 770, y: 70, cls: 'pill', html: 'HTTP', step: 4 }),
      text({ x: 900, y: 0, w: 540, html: '<b class="accent">Optional:</b> Kestrel can also be the edge server.', step: 8 }),
    ];
    JOBS.forEach(([title, sub], i) => {
      items.push(node({ x: i * 366, y: 330, w: 342, h: 150, cls: 'left', title, sub, step: i + 4, cur: String(i + 4) }));
    });
    return canvas(items) + support(
      { html: 'Clients talk to the proxy. Only the proxy talks to the app.', until: 8 },
      { html: 'A proxy is common in production, not mandatory: Kestrel is supported at the edge.', step: 8 },
    );
  },
};

const INSTANCES = [1, 2, 3];
const HIT = ['4', '5', '7'];

const loadBalancer: Slide = {
  id: 'load-balancer-flow',
  title: 'Load balancing across instances',
  subtitle: 'One public entry point, several interchangeable copies of the app.',
  minutes: 1.5,
  steps: [
    'A client sends a request to one public address.',
    'Three identical instances, each with its own Kestrel.',
    'The load balancer health-checks every instance: GET /health.',
    'Request 1 goes to instance 1.',
    'Request 2 goes to instance 2: round robin.',
    'Instance 2 fails its health check and is taken out of rotation.',
    'Request 3 skips instance 2 and goes to a healthy instance.',
    'A reverse proxy forwards; a load balancer chooses where. One product often does both.',
  ],
  notes: {
    explain: 'Scale out by running the same app several times. The load balancer keeps a list of instances, checks which are healthy, and picks one per request (or per connection). Walk three requests through it and break one instance on the way.',
    points: [
      'Instances must be interchangeable: same build, same config, no state kept only in memory that a later request depends on.',
      'Health checks: the balancer calls an endpoint on a schedule. In ASP.NET Core: builder.Services.AddHealthChecks() and app.MapHealthChecks("/health").',
      'Round robin is the simplest choice. Others: least connections, hashing on client IP or a cookie (sticky sessions).',
      'A failed instance is removed from rotation and added back when its checks pass again.',
      'Layer 7 balancers understand HTTP (paths, headers, cookies). Layer 4 balancers only see TCP or UDP connections.',
      'Reverse proxy versus load balancer: a reverse proxy forwards requests on behalf of servers; a load balancer distributes them across several servers. Nginx, IIS with ARR and cloud HTTP load balancers do both.',
      'Ask the room: "What happens to the user whose request was in flight on instance 2?" (It may fail; retries and graceful shutdown handle that.)',
    ],
    example: 'A Kubernetes Deployment with three replicas behind a Service: readiness probes play the role of health checks, and only ready pods receive traffic.',
    clarify: 'Health check is not "the process is running". A process can run and still be unable to reach its database. Decide what /health checks, and keep it fast.',
    time: '1.5 min: 20s setup, 40s three requests, 30s proxy versus balancer.',
    transition: 'When a proxy forwards a request, something is lost on the way: who the client really was.',
  },
  render: () => {
    const items = [
      node({ id: 'cl', x: 0, y: 200, w: 200, h: 100, title: 'Client', step: 1 }),
      node({ id: 'lb', x: 330, y: 180, w: 260, h: 140, title: 'Load balancer', sub: 'one public address', step: 1, cur: '3-7' }),
      edge({ id: 'in', from: 'cl.r', to: 'lb.l', step: 1 }),
      packet({ edge: 'in', step: 4 }), packet({ edge: 'in', step: 5 }), packet({ edge: 'in', step: 7 }),
    ];
    INSTANCES.forEach((n, i) => {
      const y = 20 + i * 180, cy = y + 50, down = n === 2 ? '6-8' : null;
      const hit = HIT[i];
      items.push(
        node({ id: `k${n}`, x: 800, y, w: 240, h: 100, title: 'Kestrel', sub: `instance ${n}`, step: 2, d: i * 140, cur: hit, dim: down }),
        node({ id: `a${n}`, x: 1100, y, w: 240, h: 100, cls: 'violet', title: `App #${n}`, sub: 'same build', step: 2, d: i * 140, dim: down }),
        edge({ from: `k${n}.r`, to: `a${n}.l`, step: 2, d: i * 140 }),
        edge({ id: `l${n}`, from: 'lb.r', via: [[700, 250], [700, cy]], to: `k${n}.l`, step: 2, d: i * 140, dim: down }),
        packet({ edge: `l${n}`, step: Number(hit), d: 600 }),
        text({ x: 1360, y: cy - 16, cls: 'accent', html: '✓', step: 3, until: n === 2 ? 6 : null }),
      );
    });
    items.push(
      text({ x: 1356, y: 228, cls: 'cross', html: '✕', step: 6 }),
      text({ x: 330, y: 336, cls: 'pill', html: 'GET /health', step: 3 }),
      node({ x: 0, y: 380, w: 640, h: 120, cls: 'notice', step: 8, html: '<b>Proxy vs load balancer</b><span class="sub">A proxy forwards on behalf of servers. A load balancer picks which server. Often one product.</span>' }),
    );
    return canvas(items) + support(
      { html: 'The load balancer only sends traffic to instances that pass their health checks.', until: 8 },
      { html: 'Forwarding and choosing are different jobs, often done by the same box.', step: 8 },
    );
  },
};

const SEES_BEFORE = '<b>What the app sees</b><div class="row"><code>RemoteIp</code>10.0.0.5 (the proxy)</div><div class="row"><code>Scheme</code>http</div>';
const SEES_AFTER = '<b>What the app sees</b><div class="row"><code>RemoteIp</code>203.0.113.7 (the client)</div><div class="row"><code>Scheme</code>https</div>';
const XFF = 'X-Forwarded-For: 203.0.113.7\nX-Forwarded-Proto: https';
const FH = `var fh = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor
                     | ForwardedHeaders.XForwardedProto,
};
[[mark kp cur=5]]fh.KnownProxies.Add(IPAddress.Parse("10.0.0.5"));[[/mark]]
[[mark uf cur=5-6]]app.UseForwardedHeaders(fh);[[/mark]]`;

const forwardedHeaders: Slide = {
  id: 'forwarded-headers',
  title: 'Who is the real client?',
  subtitle: 'Behind a proxy, the app sees the proxy unless headers say otherwise.',
  minutes: 1,
  steps: [
    'The client at 203.0.113.7 sends an HTTPS request.',
    'The proxy (10.0.0.5) terminates TLS and opens its own connection to Kestrel.',
    'Without help, the app sees the proxy\'s IP and plain http.',
    'The proxy adds X-Forwarded-* headers with the original details.',
    'UseForwardedHeaders applies them, only for requests from a trusted proxy.',
    'Now the app sees the real client IP and https.',
  ],
  notes: {
    explain: 'The connection Kestrel sees comes from the proxy, not from the browser. So RemoteIpAddress is the proxy and the scheme is whatever the proxy used. The proxy writes the original values into headers, and the Forwarded Headers Middleware copies them back into HttpContext. It must trust only your proxy, or any client could fake its IP.',
    points: [
      'X-Forwarded-For: original client IP. X-Forwarded-Proto: original scheme. X-Forwarded-Host (original Host) also exists, but the middleware only applies it if you add ForwardedHeaders.XForwardedHost.',
      'Why it matters: logs and rate limits need the client IP; redirects and generated links need https; cookies marked Secure need the request to look like https.',
      'ForwardedHeaders defaults to None, and only loopback proxies are trusted by default. Add your proxy to KnownProxies (or a range to the known networks list; .NET 10 renamed it KnownIPNetworks).',
      'Order: call UseForwardedHeaders before other middleware that reads the scheme or client IP.',
      'IIS out-of-process enables this middleware automatically. ASPNETCORE_FORWARDEDHEADERS_ENABLED=true turns it on for other proxies, without the KnownProxies restriction.',
      'Nginx side: proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; and proxy_set_header X-Forwarded-Proto $scheme;',
    ],
    example: 'Symptom from real projects: after moving behind a load balancer, login redirects suddenly go to http:// and every audit log shows the same IP. Both are missing forwarded headers.',
    clarify: 'Do not trust X-Forwarded-For from anywhere. Any client can send that header; only values added by your own proxy are meaningful.',
    time: '1 min: 20s problem, 20s headers, 20s middleware and trust.',
    transition: 'Put the layers together. What does a realistic production path look like?',
  },
  render: () => canvas([
    node({ id: 'cl', x: 0, y: 0, w: 300, h: 100, cls: 'mono', title: 'Client', sub: '203.0.113.7', step: 1 }),
    node({ id: 'px', x: 570, y: 0, w: 300, h: 100, cls: 'mono', title: 'Proxy', sub: '10.0.0.5', step: 2, cur: '4' }),
    node({ id: 'ap', x: 1140, y: 0, w: 300, h: 100, title: 'Kestrel + app', sub: 'private', step: 2, cur: '5' }),
    edge({ id: 'a', from: 'cl.r', to: 'px.l', step: 1, label: 'HTTPS', cls: 'accent' }),
    packet({ edge: 'a', step: 1 }),
    edge({ id: 'b', from: 'px.r', to: 'ap.l', step: 2, label: 'HTTP' }),
    packet({ edge: 'b', step: 2 }),
    node({ x: 0, y: 150, w: 600, h: 160, cls: 'panel', step: 3, until: 6, cur: '3', html: SEES_BEFORE }),
    node({ x: 0, y: 150, w: 600, h: 160, cls: 'panel', step: 6, cur: '6', html: SEES_AFTER }),
    code({ x: 0, y: 334, w: 600, h: 186, file: 'added by the proxy', lang: 'http', src: XFF, step: 4 }),
    code({ x: 640, y: 150, w: 800, h: 330, file: 'Program.cs', lang: 'csharp', src: FH, step: 5 }),
  ]) + support('Trust forwarded headers only from your own proxy.'),
};

const LAYERS = [
  ['Client', 'browser · mobile app', ''],
  ['Cloud load balancer', 'managed public entry', ''],
  ['Nginx / IIS', 'optional, depends on hosting', 'dashed'],
  ['Kestrel', 'in the app process', ''],
  ['ASP.NET Core middleware', 'pipeline', 'violet'],
  ['Endpoint', 'your code', 'violet'],
];
// [name, path, layer indexes it uses]
const SHAPES: [string, string, number[]][] = [
  ['Container platform', 'cloud LB → Kestrel', [0, 1, 3, 4, 5]],
  ['Linux VM', 'Nginx → Kestrel', [0, 2, 3, 4, 5]],
  ['Windows + IIS in-process', 'IIS → app, no Kestrel', [0, 2, 4, 5]],
  ['Kestrel at the edge', 'nothing in front', [0, 3, 4, 5]],
];

const productionLayers: Slide = {
  id: 'production-layers',
  title: 'A realistic production path',
  subtitle: 'Layers you compose, not a checklist you must complete.',
  minutes: 1,
  steps: [
    'The client.',
    'A cloud load balancer: the managed public entry point.',
    'Optionally Nginx or IIS, depending on the hosting setup.',
    'Kestrel inside the app process.',
    'ASP.NET Core middleware, then the endpoint.',
    'Follow one request through every layer.',
    'Container platform: cloud load balancer straight to Kestrel.',
    'Linux VM: Nginx in front of Kestrel.',
    'Windows with IIS in-process: IIS hosts the app, no Kestrel.',
    'Kestrel at the edge: nothing in front.',
  ],
  notes: {
    explain: 'Build the full stack top to bottom and run one request through it. Then stress the word "optional": real deployments use a subset. Light up four common shapes, one per press, so nobody leaves thinking every app needs a cloud balancer and Nginx and IIS.',
    points: [
      'The cloud load balancer (Azure Application Gateway or Load Balancer, AWS ALB or NLB, Google Cloud Load Balancing) is often the only public entry.',
      'Nginx or IIS appears when you run your own servers or need features at that level; on a container platform it is often absent.',
      'Container platforms (Azure Container Apps, Kubernetes with an ingress, AWS ECS) put a managed proxy or balancer in front of Kestrel for you.',
      'IIS in-process: IIS receives the request and runs the app inside its worker process. Kestrel is not used. Next section.',
      'Kestrel at the edge: fine for internal services or simple setups, with TLS configured in Kestrel.',
      'Layers compose: a cloud balancer in front of VMs that each run Nginx in front of Kestrel is valid, just more hops.',
    ],
    example: 'The same API deployed twice: in Azure Container Apps it is ingress → Kestrel; on an on-premises Windows server it is IIS in-process with no Kestrel. Same code, different path.',
    clarify: 'More layers is not more professional. Every hop adds latency, configuration and a place to forget forwarded headers. Choose the layers your hosting needs.',
    time: '1 min: 25s the stack and the request, 35s the four shapes.',
    transition: 'Those boxes were named IIS, Nginx and cloud load balancer. What does each one actually do?',
  },
  render: () => {
    const items = [];
    LAYERS.forEach(([title, sub, cls], i) => {
      const uses = SHAPES.map((s, k) => (s[2].includes(i) ? String(k + 7) : '')).filter(Boolean).join(',');
      const skips = SHAPES.map((s, k) => (s[2].includes(i) ? '' : String(k + 7))).filter(Boolean).join(',');
      items.push(node({ id: `l${i}`, x: 0, y: i * 88, w: 560, h: 64, cls: `band ${cls}`, title, sub, step: Math.min(i + 1, 5), cur: uses || null, dim: skips || null }));
      // arrows into or out of a skipped layer dim with it
      const gap = SHAPES.map((sh, k) => (sh[2].includes(i) && sh[2].includes(i - 1) ? '' : String(k + 7))).filter(Boolean).join(',');
      if (i) items.push(edge({ id: `p${i}`, from: `l${i - 1}.b`, to: `l${i}.t`, step: Math.min(i + 1, 5), dim: gap || null }), packet({ edge: `p${i}`, step: 6, d: (i - 1) * 350 }));
    });
    items.push(text({ x: 680, y: 0, cls: 'lane', html: 'Common shapes', step: 7 }));
    SHAPES.forEach(([title, sub], k) => {
      items.push(node({ x: 680, y: 48 + k * 114, w: 760, h: 94, cls: 'band', title, sub, step: k + 7, cur: String(k + 7) }));
    });
    return canvas(items) + support(
      { html: 'A full path from client to endpoint.', until: 7 },
      { html: 'Pick the layers your hosting needs. Only Kestrel (or IIS) and your app are always there.', step: 7 },
    );
  },
};

export const section: Section = {
  id: 'reverse-proxy', title: 'Reverse Proxy and Production Architecture', minutes: 5, slides: [whyProxy, loadBalancer, forwardedHeaders, productionLayers],
};
