import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, raw, canvas, support } = Diagram;

const iisHosting: Slide = {
  id: 'iis-hosting',
  title: 'IIS: in-process or out-of-process',
  subtitle: 'The ASP.NET Core Module decides where your app runs.',
  minutes: 1.5,
  steps: [
    'IIS, the Windows web server, receives the request in its worker process, w3wp.exe.',
    'The ASP.NET Core Module (ANCM) connects IIS to ASP.NET Core apps.',
    'In-process (the default): the app runs inside w3wp.exe on the IIS HTTP Server. No Kestrel.',
    'Follow an in-process request.',
    'Out-of-process: ANCM starts the app as a separate process running Kestrel.',
    'Follow an out-of-process request: IIS forwards it over HTTP to Kestrel.',
    'Trade-off: in-process skips a hop; out-of-process keeps the app in its own process.',
  ],
  notes: {
    explain: 'IIS is the Windows web server and hosting platform. It hosts ASP.NET Core apps through the ASP.NET Core Module, installed with the .NET Hosting Bundle. There are two models. In-process: your app is loaded into the IIS worker process and served by the IIS HTTP Server, so Kestrel is not used at all. Out-of-process: IIS acts as a reverse proxy and forwards each request to your app, which runs Kestrel in its own process.',
    points: [
      'In-process has been the default since ASP.NET Core 3.0. It avoids the extra loopback hop, so it is usually faster.',
      'Out-of-process: ANCM starts the app process, watches it, restarts it if it crashes, and proxies requests to Kestrel on localhost.',
      'The model is a project setting: <AspNetCoreHostingModel>InProcess</AspNetCoreHostingModel> or OutOfProcess, written into web.config on publish.',
      'Under IIS, the kernel-mode driver HTTP.sys receives connections first and passes them to the worker process.',
      'Out-of-process enables forwarded headers automatically, so the app sees the client IP and scheme.',
      'IIS also serves static files, manages app pools and recycles processes. With the ARR extension it can load-balance web farms.',
    ],
    example: 'An internal company app on Windows Server: publish to a folder, IIS site points at it, in-process hosting. dotnet.exe never shows up in Task Manager; the app is inside w3wp.exe.',
    clarify: '"IIS runs Kestrel" is only true for out-of-process. "We need IIS to run .NET" is no longer true: modern ASP.NET Core runs anywhere with Kestrel.',
    time: '1.5 min: 20s IIS and ANCM, 30s in-process, 30s out-of-process, 10s trade-off.',
    transition: 'On Linux servers, the reverse proxy you will meet most is Nginx.',
  },
  render: () => canvas([
    text({ x: 0, y: 0, cls: 'lane', html: 'In-process · default', step: 3 }),
    node({ id: 'r1', x: 0, y: 82, w: 170, h: 90, title: 'Request', step: 1 }),
    node({ x: 230, y: 36, w: 1210, h: 170, cls: 'region', sub: 'w3wp.exe · IIS worker process', step: 1 }),
    node({ id: 'm1', x: 270, y: 82, w: 280, h: 90, title: 'ANCM', sub: 'IIS module', step: 2, cur: '2' }),
    node({ id: 'h1', x: 620, y: 82, w: 360, h: 90, title: 'IIS HTTP Server', sub: 'instead of Kestrel', step: 3, cur: '3-4' }),
    node({ id: 'a1', x: 1050, y: 82, w: 350, h: 90, cls: 'violet', title: 'Your app', sub: 'same process', step: 3 }),
    edge({ id: 'i1', from: 'r1.r', to: 'm1.l', step: 2 }),
    edge({ id: 'i2', from: 'm1.r', to: 'h1.l', step: 3 }),
    edge({ id: 'i3', from: 'h1.r', to: 'a1.l', step: 3 }),
    packet({ edge: 'i1', step: 4 }), packet({ edge: 'i2', step: 4, d: 400 }), packet({ edge: 'i3', step: 4, d: 800 }),
    text({ x: 0, y: 256, cls: 'lane', html: 'Out-of-process', step: 5 }),
    node({ id: 'r2', x: 0, y: 342, w: 170, h: 90, title: 'Request', step: 5 }),
    node({ x: 230, y: 296, w: 400, h: 170, cls: 'region', sub: 'w3wp.exe', step: 5 }),
    node({ id: 'm2', x: 270, y: 342, w: 320, h: 90, title: 'ANCM', sub: 'starts app · proxies', step: 5, cur: '5' }),
    node({ x: 700, y: 296, w: 740, h: 170, cls: 'region', sub: 'dotnet process · your app', step: 5 }),
    node({ id: 'k2', x: 740, y: 342, w: 300, h: 90, title: 'Kestrel', sub: 'localhost port', step: 5, cur: '5-6' }),
    node({ id: 'a2', x: 1090, y: 342, w: 310, h: 90, cls: 'violet', title: 'Your app', sub: 'own process', step: 5 }),
    edge({ id: 'o1', from: 'r2.r', to: 'm2.l', step: 5 }),
    edge({ id: 'o2', from: 'm2.r', to: 'k2.l', step: 5, cls: 'accent', label: 'HTTP' }),
    edge({ id: 'o3', from: 'k2.r', to: 'a2.l', step: 5 }),
    packet({ edge: 'o1', step: 6 }), packet({ edge: 'o2', step: 6, d: 400 }), packet({ edge: 'o3', step: 6, d: 800 }),
  ]) + support(
    { html: 'IIS is a Windows web server and hosting platform. ANCM plugs ASP.NET Core into it.', until: 7 },
    { html: '<b>In-process:</b> one process, no extra hop. <b>Out-of-process:</b> IIS proxies to Kestrel.', step: 7 },
  ),
};

const NGINX = `[[mark up cur=2]]upstream myapi {
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
}[[/mark]]
server {
    [[mark tls cur=3]]listen 443 ssl;
    ssl_certificate     certs/api.crt;
    ssl_certificate_key certs/api.key;[[/mark]]
    location / {
        [[mark pp cur=4]]proxy_pass http://myapi;[[/mark]]
    }
}`;

const NGINX_JOBS = [
  ['Load balancing', 'upstream pool · round robin by default'],
  ['TLS termination', 'certificates live on Nginx'],
  ['Reverse proxy', 'proxy_pass forwards to Kestrel'],
  ['Static files', 'add a location with root: files from disk'],
];

const nginxProxy: Slide = {
  id: 'nginx-reverse-proxy',
  title: 'Nginx in front of Kestrel',
  subtitle: 'A web server and reverse proxy, configured in a few lines.',
  minutes: 1,
  steps: [
    'An Nginx site configuration.',
    'upstream: the pool of Kestrel instances, round robin by default.',
    'listen 443 ssl and the certificate: Nginx terminates TLS.',
    'proxy_pass forwards requests to the pool.',
    'Nginx can also serve static files itself.',
    'Health: open-source Nginx marks a failing server down; active checks are an NGINX Plus feature.',
  ],
  notes: {
    explain: 'Nginx is a web server and reverse proxy, very common on Linux. Read the config top to bottom: a pool of app instances, a server block that terminates TLS, and a location that forwards everything to the pool. Each block maps to one of the jobs on the right.',
    points: [
      'upstream defines the pool. With no other directive, Nginx uses weighted round robin; least_conn and ip_hash are alternatives.',
      'listen 443 ssl with ssl_certificate and ssl_certificate_key: HTTPS ends at Nginx.',
      'This config is minimal. A real one also adds proxy_set_header Host $host, X-Forwarded-For $proxy_add_x_forwarded_for and X-Forwarded-Proto $scheme, so the app learns the original host, client IP and scheme (next section).',
      'proxy_pass sends the request to the pool. Add proxy_set_header lines for Host, X-Forwarded-For and X-Forwarded-Proto (previous section).',
      'Static files: a location with root or alias serves files from disk without touching the app.',
      'Health: open-source Nginx uses passive checks. After max_fails failures within fail_timeout, a server is skipped for a while. Active health checks (the health_check directive) are part of the commercial NGINX Plus.',
      'Certificates and IPs on the slide are examples.',
    ],
    example: 'A typical Linux VM: systemd runs dotnet MyApp.Api.dll on port 8080 bound to localhost, Nginx listens on 443 and forwards to it. Only Nginx is reachable from outside.',
    clarify: 'Nginx does not run .NET code. It never loads your assembly; it only forwards HTTP to Kestrel. That is the difference from IIS in-process.',
    time: '1 min: 15s per block, 15s health.',
    transition: 'IIS, Nginx, cloud load balancers: side by side, where do they overlap and where do they differ?',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 640, h: 504, file: 'myapi.conf', badge: 'minimal', lang: 'conf', src: NGINX, step: 1 })];
    NGINX_JOBS.forEach(([title, sub], i) => {
      items.push(node({ x: 700, y: i * 102, w: 740, h: 84, cls: 'band', title, sub, step: i + 2, cur: String(i + 2) }));
    });
    items.push(node({ x: 700, y: 410, w: 740, h: 94, cls: 'notice', step: 6, html: '<b>Health checks</b><span class="sub">Passive in open-source Nginx (max_fails). Active checks: NGINX Plus.</span>' }));
    return canvas(items) + support('Nginx forwards HTTP to Kestrel. It never runs your .NET code.');
  },
};

const ROLES = [
  ['Primary role', 'Windows web server · app host', 'Web server · reverse proxy', 'Managed public entry point'],
  ['TLS termination', 'Yes', 'Yes', 'Yes, on most offerings'],
  ['Load balancing', 'With the ARR extension', 'Yes: upstream pools', 'Yes: its core job'],
  ['Health checks', 'With ARR', 'Passive; active in NGINX Plus', 'Yes: active probes'],
  ['Static files', 'Yes', 'Yes', 'Not its job: use a CDN'],
  ['Runs .NET code', 'Yes: in-process, or starts it', 'No: proxies to Kestrel', 'No: forwards to instances'],
];

const rolesCompared: Slide = {
  id: 'edge-roles-compared',
  title: 'IIS, Nginx and cloud load balancers',
  subtitle: 'Overlapping jobs, different primary roles.',
  minutes: 1.5,
  steps: [
    'Primary role: host, proxy, managed entry point.',
    'TLS termination: all three can do it.',
    'Load balancing: core for the cloud balancer, built in for Nginx, an extension for IIS.',
    'Health checks differ in depth.',
    'Static files: IIS and Nginx, not the load balancer.',
    'Running .NET code: only IIS hosts the app process.',
    'Overlap is not sameness: pick by primary role.',
  ],
  notes: {
    explain: 'Do not present these as three brands of the same thing. Read the table row by row. The first row is the one that matters: IIS hosts apps on Windows, Nginx is a web server and reverse proxy, a cloud load balancer is a managed service that spreads traffic across instances. The other rows show where their features overlap.',
    points: [
      'IIS: Windows only. Hosts ASP.NET Core through ANCM; can load-balance web farms with Application Request Routing (ARR), which also does health monitoring.',
      'Nginx: runs mostly on Linux and in containers. Reverse proxy, load balancer, TLS terminator and static file server in one process.',
      'Cloud load balancer: Azure Application Gateway or Load Balancer, AWS ALB or NLB, Google Cloud Load Balancing. Health probes, scaling, managed certificates; you do not patch the servers.',
      'Layer 7 balancers (HTTP-aware) can route by path or host. Layer 4 balancers (TCP/UDP) only spread connections.',
      'They compose: a cloud balancer in front of VMs running Nginx, or in front of Windows servers running IIS.',
    ],
    example: 'Moving an IIS-hosted app to Linux containers: IIS\'s hosting job goes to Kestrel in the container, its proxy and TLS job goes to the platform ingress or a cloud load balancer.',
    clarify: '"Can do TLS" in three columns does not make them interchangeable. A cloud load balancer cannot host your app; Nginx cannot run .NET; IIS does not give you managed multi-region failover.',
    time: '1.5 min: 25s first row, 10s per remaining row, 20s summary.',
    transition: 'Every platform needs something to accept requests. How do Node.js and Python split the same work?',
  },
  render: () => {
    const cols = 'grid-template-columns:250px 1fr 1fr 1fr';
    const html = '<div class="cmp">'
      + `<div class="row head" data-step="1" style="${cols}"><span></span><span>IIS</span><span>Nginx</span><span class="r">Cloud load balancer</span></div>`
      + ROLES.map(([k, a, b, c], i) => `<div class="row" data-step="${i + 1}" style="${cols}"${i === 0 ? ' data-cur="7"' : ''}><span class="k">${k}</span><span class="l">${a}</span><span class="l">${b}</span><span class="l">${c}</span></div>`).join('')
      + '</div>';
    return canvas([raw({ html })]) + support(
      { html: 'Same column headings, different jobs. Read the first row first.', until: 7 },
      { html: 'Overlap is not sameness: choose by <b>primary role</b>, then compose.', step: 7 },
    );
  },
};

export const section: Section = {
  id: 'iis-nginx-cloud', title: 'IIS, Nginx and Cloud Load Balancers', minutes: 4, slides: [iisHosting, nginxProxy, rolesCompared],
};
