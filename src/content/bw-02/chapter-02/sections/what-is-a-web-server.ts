import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const REQUEST = `[[mark rl cur=2]]GET /api/products HTTP/1.1[[/mark]]
[[mark rh cur=3]]Host: example.com
Accept: application/json[[/mark]]`;

const RESPONSE = `[[mark sl cur=5]]HTTP/1.1 200 OK[[/mark]]
[[mark hd cur=6]]Content-Type: application/json[[/mark]]

[[mark bd cur=6]][
  { "id": 1, "name": "Laptop" }
][[/mark]]`;

const ANATOMY = [
  'Request line: method <b>GET</b>, path <b>/api/products</b>, protocol version.',
  'Headers: <b>Host</b> names the site, <b>Accept</b> asks for JSON.',
  'The request travels to the server that owns example.com.',
  'Status line: <b>200 OK</b>. The request succeeded.',
  'Headers describe the body; a blank line ends them; then the body.',
  'The browser hands the JSON to the code that called fetch().',
];

const roundTrip: Slide = {
  id: 'http-round-trip',
  title: 'What happens when a browser sends a request?',
  subtitle: 'An HTTP request goes out, an HTTP response comes back.',
  minutes: 1.5,
  steps: [
    'The browser needs the product list: fetch("/api/products").',
    'Request line: method, path and protocol version.',
    'Headers: Host and Accept.',
    'The request travels to the web server.',
    'The server answers with a status line: 200 OK.',
    'Response headers, a blank line, then the JSON body.',
    'The response travels back to the browser.',
    'One request, one response. Status codes tell the client what happened.',
  ],
  notes: {
    explain: 'Start from what the audience already knows: a fetch() call in the browser. Slow it down into the two messages HTTP actually sends. A request is a method, a path, a version and headers; a response is a status line, headers and an optional body. Everything else in this chapter is about who receives the request and who writes the response.',
    points: [
      'The request line has three parts: method (GET), target path (/api/products) and protocol version (HTTP/1.1).',
      'Host is required in HTTP/1.1: one IP address can serve many sites, and Host says which one is meant.',
      'Accept is the client saying what it can handle. The server may honour it or not.',
      'The response starts with a status line. 2xx success, 3xx redirect, 4xx client error, 5xx server error.',
      'A blank line separates headers from the body. Content-Type tells the client how to read the body.',
      'HTTP/1.1 is a text format on the wire. HTTP/2 and HTTP/3 carry the same methods, headers and status codes in a binary framing.',
      'Ask the room: "Who has seen this in the browser dev tools?" Open the Network tab live and click one request: same fields.',
    ],
    example: 'Live demo, 30 s: in a terminal run curl -v https://example.com and point at the lines starting with > (request) and < (response).',
    clarify: 'The URL path is not a file path. /api/products does not mean there is a folder called api on the server; the server decides what the path means.',
    time: '1.5 min: 40s request, 40s response, 10s status classes.',
    transition: 'That request had to reach something that was waiting for it. What does "waiting" mean for a server?',
  },
  render: () => canvas([
    node({ id: 'br', x: 0, y: 0, w: 260, h: 110, title: 'Browser', sub: 'fetch("/api/products")', step: 1, cur: '1,7' }),
    node({ id: 'ws', x: 1180, y: 0, w: 260, h: 110, title: 'Web server', sub: 'example.com', step: 1, cur: '4-6' }),
    edge({ id: 'req', from: [260, 34], to: [1180, 34], step: 4, label: 'HTTP request', cls: 'accent' }),
    packet({ edge: 'req', step: 4 }),
    edge({ id: 'res', from: [1180, 78], to: [260, 78], step: 7, label: 'HTTP response', ly: 24, cls: 'accent' }),
    packet({ edge: 'res', step: 7 }),
    code({ x: 0, y: 150, w: 690, h: 200, file: 'request', lang: 'http', src: REQUEST, step: 2 }),
    code({ x: 750, y: 150, w: 690, h: 330, file: 'response', lang: 'http', src: RESPONSE, step: 5 }),
    text({ x: 0, y: 376, w: 690, cls: 'caps stack', html: ANATOMY.map((c, i) => `<p data-cur="${i + 2}">${c}</p>`).join(''), step: 2, until: 8 }),
    text({ x: 0, y: 380, cls: 'pill accent', html: '2xx success', step: 8 }),
    text({ x: 190, y: 380, cls: 'pill', html: '3xx redirect', step: 8 }),
    text({ x: 0, y: 436, cls: 'pill', html: '4xx client error', step: 8 }),
    text({ x: 240, y: 436, cls: 'pill', html: '5xx server error', step: 8 }),
  ]) + support(
    { html: 'HTTP is a request–response protocol: the client asks, the server answers.', until: 8 },
    { html: 'Every request gets exactly one response, even when the answer is an error.', step: 8 },
  ),
};

const WEB_SERVER = '<b>Web server</b><div class="row"><code>accept</code>connections on a port</div><div class="row"><code>parse</code>bytes into HTTP requests</div><div class="row"><code>write</code>HTTP responses back</div>';
const BACKEND = '<b>Backend application</b><div class="row"><code>route</code>which code handles /api/products</div><div class="row"><code>logic</code>rules, database, other services</div><div class="row"><code>decide</code>status, headers and body</div>';

const listening: Slide = {
  id: 'listening-and-connections',
  title: 'Listening on a port',
  subtitle: 'Connections carry requests; HTTP rides on a transport.',
  minutes: 1.5,
  steps: [
    'A server process binds port 443 and listens for connections.',
    'The browser opens a TCP connection to that port (with TLS for HTTPS).',
    'Several HTTP requests can reuse one connection.',
    'Layers: HTTP is the application protocol; TCP is the transport underneath.',
    'HTTP/3 is different: it runs over QUIC, which runs over UDP.',
    'A web server accepts connections, parses HTTP and writes responses.',
    'The backend application decides what each response says.',
  ],
  notes: {
    explain: 'Listening means a process has asked the operating system for a port and is waiting for connections on it. The browser first opens a connection, then sends HTTP requests over it. Separate the two ideas: a connection is the pipe, a request is a message in the pipe. Then split the work between the web server (the pipe and the message format) and the application (what the answer is).',
    points: [
      'A port is a number on an IP address. Only one process can normally listen on a given address and port; a second one gets "address already in use".',
      'HTTPS defaults to port 443, plain HTTP to 80. Development servers often use 5000, 3000 or 8000.',
      'HTTP/1.1 and HTTP/2 use TCP. For HTTPS, a TLS handshake runs on top of TCP before any HTTP is sent.',
      'Keep-alive: an HTTP/1.1 connection can carry many requests, one after another. HTTP/2 multiplexes many requests at the same time on one connection.',
      'HTTP/3 uses QUIC, a transport that runs over UDP and includes TLS 1.3. Same HTTP semantics, different transport.',
      'The web server owns sockets, parsing, timeouts and limits. The application owns routes, rules and data.',
      'Ask the room: "If ten requests come from one browser tab, how many connections?" Often one or a few, not ten.',
    ],
    example: 'On a Linux server, ss -ltnp lists listening TCP sockets with the owning process. On macOS, lsof -iTCP -sTCP:LISTEN does the same.',
    clarify: 'Do not say "HTTP is TCP". HTTP is an application protocol that most often runs over TCP; HTTP/3 does not use TCP at all. Also, "web server" and "backend" are roles: one program can play both, as we will see with Kestrel.',
    time: '1.5 min: 30s listening and connection, 30s layers and HTTP/3, 30s server versus application.',
    transition: 'In .NET, which program is doing the listening? Meet Kestrel.',
  },
  render: () => canvas([
    node({ id: 'br', x: 0, y: 40, w: 220, h: 100, title: 'Browser', sub: 'client', step: 2 }),
    node({ x: 480, y: 0, w: 380, h: 160, cls: 'region', sub: 'server process', step: 1 }),
    node({ id: 'sock', x: 520, y: 50, w: 300, h: 80, cls: 'mono', title: 'listening :443', step: 1, cur: '1' }),
    edge({ id: 'conn', from: 'br.r', to: 'sock.l', step: 2, cls: 'accent', label: 'TCP connection' }),
    packet({ edge: 'conn', step: 3 }),
    packet({ edge: 'conn', step: 3, d: 500 }),
    packet({ edge: 'conn', step: 3, d: 1000 }),
    text({ x: 0, y: 150, w: 470, html: 'One connection, <b>many requests</b>: keep-alive (HTTP/1.1), multiplexing (HTTP/2).', step: 3 }),
    node({ x: 0, y: 230, w: 440, h: 62, cls: 'band', title: 'HTTP/1.1 · HTTP/2', sub: 'application', step: 4, cur: '4' }),
    node({ x: 0, y: 302, w: 440, h: 62, cls: 'band', title: 'TLS', sub: 'for HTTPS', step: 4 }),
    node({ x: 0, y: 374, w: 440, h: 62, cls: 'band', title: 'TCP', sub: 'transport', step: 4, cur: '4' }),
    node({ x: 470, y: 230, w: 390, h: 62, cls: 'band', title: 'HTTP/3', sub: 'application', step: 5, cur: '5' }),
    node({ x: 470, y: 302, w: 390, h: 134, cls: 'band', title: 'QUIC', sub: 'includes TLS 1.3', step: 5, cur: '5' }),
    node({ x: 0, y: 446, w: 440, h: 62, cls: 'band os', title: 'IP', sub: 'network', step: 4 }),
    node({ x: 470, y: 446, w: 390, h: 62, cls: 'band os', title: 'UDP · IP', sub: 'network', step: 5 }),
    node({ x: 920, y: 0, w: 520, h: 236, cls: 'panel', step: 6, cur: '6', html: WEB_SERVER }),
    node({ x: 920, y: 266, w: 520, h: 236, cls: 'panel', step: 7, cur: '7', html: BACKEND }),
  ]) + support(
    { html: '<b>HTTP</b> is the application protocol. <b>TCP</b> is a common transport for it, not the only one.', until: 6 },
    { html: 'The web server handles connections and HTTP. The application decides what the answer is.', step: 6 },
  ),
};

export const section: Section = {
  id: 'what-is-a-web-server', title: 'What Is a Web Server?', minutes: 3, slides: [roundTrip, listening],
};
