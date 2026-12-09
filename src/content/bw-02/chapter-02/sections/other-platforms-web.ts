import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, button, packet, raw, canvas, support } = Diagram;

// [platform, server, server note, glue, framework, framework note, your code]
const STACKS: [string, string, string, string, string, string, string][] = [
  ['.NET', 'Kestrel', 'ships with ASP.NET Core', 'HttpContext', 'ASP.NET Core', 'middleware · routing', 'Endpoint'],
  ['Node.js', 'node:http', 'built into the runtime', '(req, res)', 'Express / Fastify', 'routing · middleware', 'Route handler'],
  ['Python ASGI', 'Uvicorn', 'ASGI server', 'ASGI', 'FastAPI', 'ASGI framework', 'async endpoint'],
  ['Python WSGI', 'Gunicorn', 'WSGI server', 'WSGI', 'Flask', 'WSGI framework', 'view function'],
];

const serverVsFramework: Slide = {
  id: 'server-vs-framework',
  title: 'Server and framework, across platforms',
  subtitle: 'Every stack splits accepting requests from handling them.',
  minutes: 1.5,
  steps: [
    'Three jobs: a server, a framework, your code.',
    '.NET: Kestrel, ASP.NET Core, an endpoint.',
    'Node.js: the built-in HTTP server, Express or Fastify, a route handler.',
    'Python ASGI: Uvicorn runs a FastAPI app.',
    'Python WSGI: Gunicorn runs a Flask app.',
    'The server row: every platform has one.',
    'The framework row: routing and middleware live here.',
  ],
  notes: {
    explain: 'Same three jobs on every platform: something accepts connections and parses HTTP, something routes requests and runs middleware, and your code produces the answer. Fill the grid one column at a time, then read it across by row.',
    points: [
      'Node.js has an HTTP server in the runtime: the node:http module. Express and Fastify are frameworks that create and use that server.',
      'Python splits server and framework into separate packages joined by a specification. WSGI (PEP 3333) is synchronous; ASGI is its asynchronous successor.',
      'Uvicorn is an ASGI server; FastAPI is an ASGI framework built on Starlette.',
      'Gunicorn is a WSGI server with a pre-fork worker model; Flask is a WSGI framework. Flask\'s built-in development server is not for production.',
      'In .NET, Kestrel and ASP.NET Core ship together, and the hand-off object is HttpContext.',
      'The glue labels between rows show what crosses the boundary: HttpContext, (req, res), an ASGI or WSGI call.',
    ],
    example: 'A FastAPI service in production: uvicorn main:app, often several workers, behind the same kinds of proxies and load balancers we saw for .NET.',
    clarify: 'FastAPI does not "listen on a port" by itself; Uvicorn does. Express does not implement HTTP parsing; node:http does. In each case the framework is not the server.',
    time: '1.5 min: 15s per column, 30s reading the rows.',
    transition: 'Here is the smallest working code for each column, and who does the listening.',
  },
  render: () => {
    const items = [
      text({ x: 0, y: 128, w: 190, cls: 'lane', html: 'Server', step: 1 }),
      text({ x: 0, y: 268, w: 190, cls: 'lane', html: 'Framework', step: 1 }),
      text({ x: 0, y: 410, w: 190, cls: 'lane', html: 'Your code', step: 1 }),
    ];
    STACKS.forEach(([platform, server, sNote, glue, fw, fNote, mine], i) => {
      const x = 200 + i * 312, step = i + 2, w = 288;
      items.push(
        node({ id: `b${i}`, x, y: 0, w, h: 64, cls: 'sm', tag: platform, title: 'Browser', step }),
        node({ id: `s${i}`, x, y: 104, w, h: 100, title: server, sub: sNote, step, cur: '6' }),
        node({ id: `f${i}`, x, y: 244, w, h: 100, cls: 'violet', title: fw, sub: fNote, step, cur: '7' }),
        node({ id: `c${i}`, x, y: 384, w, h: 80, cls: 'sm', title: mine, step }),
        edge({ id: `bs${i}`, from: `b${i}.b`, to: `s${i}.t`, step }),
        edge({ id: `sf${i}`, from: `s${i}.b`, to: `f${i}.t`, step, label: glue, ly: 0 }),
        edge({ id: `fc${i}`, from: `f${i}.b`, to: `c${i}.t`, step }),
        packet({ edge: `bs${i}`, step }), packet({ edge: `sf${i}`, step, d: 350 }), packet({ edge: `fc${i}`, step, d: 700 }),
      );
    });
    return canvas(items) + support(
      { html: 'A <b>server</b> accepts connections and speaks HTTP. A <b>framework</b> routes requests to your code.', until: 6 },
      { html: 'Every platform needs both jobs. Where the boundary sits differs.', step: 6 },
    );
  },
};

const NET = `// Program.cs: Kestrel starts inside your app
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/hello", () => "hello");

app.Run(); // Kestrel listens here

// run: dotnet run`;

const NODE = `// Built in: the node:http server
const http = require("node:http");
http.createServer((req, res) => res.end("hello"))
    .listen(3000);

// Express: a framework on top of node:http
const app = require("express")();
app.get("/hello", (req, res) => res.send("hello"));
app.listen(3001); // creates a node:http server`;

const ASGI = `# main.py: FastAPI is an ASGI application
from fastapi import FastAPI

app = FastAPI()

@app.get("/hello")
async def hello():
    return "hello"

# run: uvicorn main:app --port 8000`;

const WSGI = `# app.py: Flask is a WSGI application
from flask import Flask

app = Flask(__name__)

@app.get("/hello")
def hello():
    return "hello"

# run: gunicorn app:app --workers 4`;

const TABS: [string, string, string, string][] = [
  ['net', '.NET', 'Kestrel', 'ASP.NET Core'],
  ['node', 'Node.js', 'Node.js HTTP server', 'Express / Fastify'],
  ['asgi', 'Python ASGI', 'Uvicorn', 'FastAPI'],
  ['wsgi', 'Python WSGI', 'Gunicorn', 'Flask'],
];
const WHO = {
  net: '<b>Kestrel</b> runs inside your app process. dotnet run starts both.',
  node: '<b>node:http</b> is part of the runtime. app.listen() creates that server for Express.',
  asgi: '<b>Uvicorn</b> is the process you start. It imports main:app and calls it per request.',
  wsgi: '<b>Gunicorn</b> starts worker processes. Each imports app:app and calls it per request.',
};
const tabSteps = ['net', 'net', 'node', 'asgi', 'wsgi', 'wsgi'];

const serverCode: Slide = {
  id: 'server-code-compared',
  title: 'Who is listening?',
  subtitle: 'The smallest web app on each platform, and which program owns the port.',
  minutes: 1.5,
  steps: [
    '.NET: app.Run() starts Kestrel inside your process.',
    'Node.js: node:http is built in; Express creates the server for you.',
    'Python ASGI: you start Uvicorn, and Uvicorn imports the FastAPI app.',
    'Python WSGI: you start Gunicorn, and Gunicorn imports the Flask app.',
    'Every platform needs a server and a framework. The boundary differs.',
  ],
  notes: {
    explain: 'Same tiny endpoint, four ways. The question for each tab is "which program owns the port?" In .NET and Node.js it is your own process: you run your code and the server starts inside it. In Python you run the server, and the server loads your code. The table on the right is the summary to remember.',
    points: [
      '.NET: dotnet run starts your app; app.Run() starts Kestrel in the same process.',
      'Node.js: require("node:http") is the built-in server. Express\'s app.listen() calls http.createServer and listen for you. Fastify also builds on Node\'s HTTP server.',
      'Python ASGI: uvicorn main:app means "import app from main.py and serve it". FastAPI never opens a socket itself.',
      'Python WSGI: gunicorn app:app --workers 4 starts four worker processes, each with its own copy of the Flask app.',
      'Flask has a development server (flask run). Its docs say not to use it in production; use a WSGI server such as Gunicorn.',
      'Clicking a tab overrides the current step; the next press continues from the script.',
    ],
    example: 'In a Dockerfile you can see the difference: ENTRYPOINT ["dotnet", "MyApp.Api.dll"] or CMD ["node", "server.js"] start your code; CMD ["uvicorn", "main:app", "--host", "0.0.0.0"] starts the server, which loads your code.',
    clarify: 'Not a performance ranking. All four are used in production; the point is who does which job.',
    time: '1.5 min: 20s per tab, 10s the lesson.',
    transition: 'Let us put the whole chapter into one request journey.',
  },
  onStep: (el, step, setView) => setView(el, 'tab', tabSteps[step]),
  render: () => {
    const items = TABS.map(([key, label], i) => button({ x: i * 216, y: 0, w: 200, h: 56, label, set: `tab:${key}`, cls: 'tab', step: 1 }));
    const html = '<div class="cmp" style="left:920px;width:520px">'
      + '<div class="row head" style="grid-template-columns:150px 1fr 1fr;gap:0 16px"><span>Platform</span><span>Server</span><span class="r">Framework</span></div>'
      + TABS.map(([key, label, server, fw]) => `<div class="row" data-lit="tab:${key}" style="grid-template-columns:150px 1fr 1fr;gap:0 16px;font-size:21px"><span class="k" style="font-size:17px">${label}</span><span class="l">${server}</span><span class="r">${fw}</span></div>`).join('')
      + '</div>';
    items.push(
      code({
        x: 0, y: 76, w: 880, h: 444, step: 1,
        variants: [
          { show: 'tab:net', file: 'Program.cs', lang: 'csharp', src: NET },
          { show: 'tab:node', file: 'server.js', lang: 'js', src: NODE },
          { show: 'tab:asgi', file: 'main.py (FastAPI)', lang: 'py', src: ASGI },
          { show: 'tab:wsgi', file: 'app.py (Flask)', lang: 'py', src: WSGI },
        ],
      }),
      raw({ html: `<div style="position:absolute;top:0" data-step="1">${html}</div>` }),
      text({ x: 920, y: 360, w: 520, cls: 'stack', step: 1, html: Object.entries(WHO).map(([k, v]) => `<p style="margin:0" data-show="tab:${k}">${v}</p>`).join('') }),
    );
    return canvas(items) + support(
      { html: 'In .NET and Node.js your process owns the port. In Python the server process loads your app.', until: 5 },
      { html: 'Every platform needs a way to accept requests. The <b>server/framework boundary</b> differs.', step: 5 },
    );
  },
};

const JOURNEY = [
  ['Browser', 'sends GET'], ['Internet', 'DNS · TCP/QUIC'], ['Proxy / LB', 'TLS · routing'], ['Kestrel', 'parses HTTP'],
  ['Middleware', 'auth · routing'], ['Endpoint', 'your code'], ['Response', '200 OK · JSON'],
];
const SUMMARY_A = '<b>Servers</b><div class="row"><code>web server</code>accepts connections, speaks HTTP</div><div class="row"><code>Kestrel</code>ASP.NET Core\'s built-in, cross-platform server</div><div class="row"><code>Node/Python</code>same jobs, different boundaries</div>';
const SUMMARY_B = '<b>In front of the app</b><div class="row"><code>proxy</code>public layer: TLS, routing, protection</div><div class="row"><code>balancer</code>spreads traffic, checks health</div><div class="row"><code>roles</code>IIS, Nginx, cloud LB overlap, differ</div>';

const journey: Slide = {
  id: 'request-journey',
  title: 'The whole journey',
  subtitle: 'From a browser to your endpoint and back.',
  minutes: 1,
  steps: [
    'The browser sends a request across the internet.',
    'A load balancer or reverse proxy receives it at the edge.',
    'Kestrel parses it and hands an HttpContext to ASP.NET Core.',
    'Middleware runs, then the endpoint.',
    'The response travels back to the browser.',
    'Servers: web server, Kestrel, other platforms.',
    'In front of the app: proxies, load balancers, IIS, Nginx, cloud.',
    'Next: how the application handles many things at once.',
  ],
  notes: {
    explain: 'Replay the whole chapter as one request. Each press adds one hop and names the chapter section it came from. Then the two summary panels, then hand over to Chapter 3.',
    points: [
      'A web server accepts HTTP traffic: connections in, requests parsed, responses written.',
      'Kestrel is ASP.NET Core\'s built-in, cross-platform web server.',
      'Reverse proxies add a public-facing traffic layer: TLS, routing, protection.',
      'Load balancers distribute traffic across instances and check their health.',
      'IIS, Nginx and cloud load balancers have different primary roles that sometimes overlap.',
      'Node.js and Python have the same server and framework jobs, split differently.',
      'Ask the room: "Which boxes on this line are optional?" (Internet and the proxy/LB layer depend on hosting; Kestrel can be replaced by IIS in-process.)',
    ],
    example: 'Map it to your own project: which cloud service is your edge, does Nginx exist, which port does Kestrel listen on in the container?',
    clarify: 'The proxy/LB box is drawn once but can be several layers, or none. The rest of the path is always there in some form.',
    time: '1 min: 30s the journey, 20s the summary, 10s the hand-off.',
    transition: 'Now that we understand how requests reach our application, let\'s look at how the application handles many things at once.',
  },
  render: () => {
    const items = [];
    const steps = [1, 1, 2, 3, 4, 4, 5];
    JOURNEY.forEach(([title, sub], i) => {
      items.push(node({ id: `j${i}`, x: i * 212, y: 0, w: 168, h: 100, cls: `sm${i >= 4 && i <= 5 ? ' violet' : ''}`, title, sub, step: steps[i], cur: String(steps[i]) }));
      if (i && i < 6) items.push(edge({ id: `h${i}`, from: `j${i - 1}.r`, to: `j${i}.l`, step: steps[i] }), packet({ edge: `h${i}`, step: steps[i], d: i === 5 ? 400 : 0 }));
    });
    items.push(
      edge({ id: 'back', from: 'j6.b', via: [[1356, 140], [84, 140]], to: 'j0.b', step: 5, d: 300, cls: 'accent', label: 'HTTP response', ly: 22 }),
      edge({ from: 'j5.r', to: 'j6.l', step: 5, cls: 'accent' }),
      packet({ edge: 'back', step: 5, d: 400 }),
      node({ x: 0, y: 220, w: 700, h: 200, cls: 'panel', step: 6, cur: '6', html: SUMMARY_A }),
      node({ x: 740, y: 220, w: 700, h: 200, cls: 'panel', step: 7, cur: '7', html: SUMMARY_B }),
      text({ x: 0, y: 452, cls: 'pill accent', html: 'Next: Chapter 3', step: 8 }),
    );
    return canvas(items) + support(
      { html: 'One request, every layer: edge, server, framework, your code, and back.', until: 8 },
      { html: 'Now that we understand how requests reach our application, let\'s look at how it handles many things at once.', step: 8 },
    );
  },
};

export const section: Section = {
  id: 'other-platforms-web', title: 'How Other Platforms Handle Web Requests', minutes: 4, slides: [serverVsFramework, serverCode, journey],
};
