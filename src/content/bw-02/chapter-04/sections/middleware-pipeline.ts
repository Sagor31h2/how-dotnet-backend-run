import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, canvas, support } = Diagram;

const USE = `app.Use(async (context, next) =>
{
    [[mark b cur=2]]Console.WriteLine("Before next middleware");[[/mark]]

    [[mark n cur=3-4]]await next();[[/mark]]

    [[mark a cur=5]]Console.WriteLine("After next middleware");[[/mark]]
});`;
// Hand-placed: pill widths follow their text.
const PILL_AT = [{ x: 0, y: 396 }, { x: 300, y: 396 }, { x: 560, y: 396 }, { x: 0, y: 452 }, { x: 370, y: 452 }];
const CAN = ['inspect the request', 'work before next', 'call next', 'change the response after', 'short-circuit: skip next'];

const whatIsMiddleware: Slide = {
  id: 'what-is-middleware',
  title: 'What is middleware?',
  subtitle: 'A component that wraps everything after it in the pipeline.',
  minutes: 1.5,
  steps: [
    'Inline middleware registered with app.Use.',
    'The request arrives: code before next() runs.',
    'await next() hands the request to the rest of the pipeline.',
    'Downstream components and the endpoint run; the response comes back.',
    'Code after next() runs on the way out.',
    'What middleware can do: inspect, act before, call next, act after, or short-circuit.',
  ],
  notes: {
    explain: 'Middleware is a function that receives the HttpContext and a next delegate. Code before await next() sees the request on the way in. await next() runs everything downstream. Code after it sees the response on the way out. Not calling next at all ends the request right there.',
    points: [
      'context is the HttpContext: Request, Response, User, RequestServices.',
      'next is the rest of the pipeline, packaged as a delegate.',
      'await next(): Chapter 3 applies. While downstream code awaits I/O, no thread is held.',
      'After next() the response may already have started streaming; changing headers then throws. Use Response.OnStarting for late headers.',
      'Short-circuit: write a response and return without calling next (static files, auth failures, UseHealthChecks).',
      'Built-in middleware (UseHttpsRedirection, UseAuthentication) is the same idea packaged in classes.',
      'Demo step 4 (60 s): add this app.Use block to MyApp.Api, call the endpoint, show the two lines in the console.',
    ],
    example: 'A timing middleware: start a Stopwatch before next(), log the elapsed time after it. Every request in the app is measured without touching any controller.',
    clarify: 'Middleware is not called "once at startup". app.Use registers it once; it runs for every request.',
    time: '1.5 min: 50s the code, 40s the abilities.',
    transition: 'Put two of these in a row and watch the order.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 780, h: 370, file: 'Program.cs', lang: 'csharp', src: USE, step: 1 }),
    node({ x: 840, y: 0, w: 380, h: 420, cls: 'region', sub: 'middleware', step: 1 }),
    node({ id: 'bf', x: 870, y: 50, w: 320, h: 80, title: 'before', sub: 'request in', step: 2, cur: '2' }),
    node({ id: 'nx', x: 870, y: 180, w: 320, h: 80, cls: 'mono', title: 'await next()', step: 3, cur: '3' }),
    node({ id: 'af', x: 870, y: 310, w: 320, h: 80, title: 'after', sub: 'response out', step: 5, cur: '5' }),
    node({ id: 'rest', x: 1260, y: 160, w: 180, h: 120, cls: 'violet', title: 'rest of pipeline', step: 3, cur: '4' }),
    edge({ id: 'e1', from: 'bf.b', to: 'nx.t', step: 3 }), packet({ edge: 'e1', step: 3 }),
    edge({ id: 'e2', from: 'nx.r', to: [1260, 200], step: 3, cls: 'accent' }), packet({ edge: 'e2', step: 3, d: 300 }),
    edge({ id: 'e3', from: [1260, 250], via: [[1230, 250], [1230, 350]], to: 'af.r', step: 4, cls: 'accent' }), packet({ edge: 'e3', step: 4 }),
    ...CAN.map((c, i) => text({ ...PILL_AT[i], cls: 'pill', html: c, step: 6, d: i * 100 })),
  ]) + support('Before next, call next, after next. Skip next to end the request early.'),
};

const LOG = '[[mark l1 step=1]]A: before[[/mark]]\n[[mark l2 step=2]]B: before[[/mark]]\n[[mark l3 step=3]]endpoint: GET /api/products/42[[/mark]]\n[[mark l4 step=4]]B: after[[/mark]]\n[[mark l5 step=5]]A: after[[/mark]]';

const trace: Slide = {
  id: 'middleware-trace',
  title: 'In through A and B, out through B and A',
  subtitle: 'The request path and the response path are mirror images.',
  minutes: 2,
  steps: [
    'Middleware A runs its "before" code.',
    'A calls next: middleware B runs its "before" code.',
    'B calls next: the endpoint executes.',
    'The endpoint returns: B\'s "after" code runs.',
    'Then A\'s "after" code runs.',
    'The response leaves. Registration order on the way in, reverse order on the way out.',
  ],
  notes: {
    explain: 'Two middleware registered A then B, and an endpoint. Follow the console output line by line. The request goes down through A and B; the response comes back up through B and then A. This nesting is the whole mental model of the pipeline: each middleware wraps the ones registered after it.',
    points: [
      'Incoming path: middleware run in the order they were registered.',
      'Outgoing path: their after-code runs in reverse order, as each await next() returns.',
      'A wraps B, B wraps the endpoint: like nested function calls, or Russian dolls.',
      'Because of the nesting, the first middleware sees everything that happens later, including exceptions.',
      'Live demo (60 s): register two app.Use blocks printing A and B, call /api/products/42, show this exact output.',
    ],
    example: 'Express and Koa developers will recognize this: Koa middleware with await next() behaves the same way.',
    clarify: 'The response is not sent "after A finishes" only. Once something writes the body, bytes can start flowing to the client while after-code is still pending; that is why late header changes fail.',
    time: '2 min: 15s per step, 30s on the nesting idea.',
    transition: 'Now with real middleware, in a real order.',
  },
  render: () => canvas([
    text({ x: 40, y: 0, cls: 'lane', html: 'incoming ↓', step: 1 }),
    text({ x: 520, y: 0, cls: 'lane', html: 'outgoing ↑', step: 4 }),
    node({ id: 'ai', x: 40, y: 40, w: 360, h: 90, title: 'A: before', step: 1, cur: '1' }),
    node({ id: 'bi', x: 40, y: 185, w: 360, h: 90, title: 'B: before', step: 2, cur: '2' }),
    node({ id: 'ep', x: 40, y: 330, w: 840, h: 90, cls: 'violet', title: 'Endpoint executes', sub: 'ProductsController.GetById', step: 3, cur: '3' }),
    node({ id: 'bo', x: 520, y: 185, w: 360, h: 90, title: 'B: after', step: 4, cur: '4' }),
    node({ id: 'ao', x: 520, y: 40, w: 360, h: 90, title: 'A: after', step: 5, cur: '5' }),
    edge({ id: 'd1', from: 'ai.b', to: 'bi.t', step: 2, cls: 'accent' }), packet({ edge: 'd1', step: 2 }),
    edge({ id: 'd2', from: 'bi.b', to: [220, 330], step: 3, cls: 'accent' }), packet({ edge: 'd2', step: 3 }),
    edge({ id: 'u1', from: [700, 330], to: 'bo.b', step: 4 }), packet({ edge: 'u1', step: 4 }),
    edge({ id: 'u2', from: 'bo.t', to: 'ao.b', step: 5 }), packet({ edge: 'u2', step: 5 }),
    text({ x: 0, y: 450, w: 900, html: '<b>In:</b> registration order. <b>Out:</b> reverse order.', step: 6 }),
    code({ x: 960, y: 0, w: 480, h: 240, file: 'console', lang: 'term', cls: 'term', src: LOG, step: 1 }),
    node({ x: 960, y: 280, w: 480, h: 140, cls: 'notice', step: 6, html: '<b>Nested, not sequential</b><span class="sub">A wraps B; B wraps the endpoint.</span>' }),
  ]) + support('Each middleware wraps everything registered after it.'),
};

const PIPE = `[[mark e cur=2]]app.UseExceptionHandler();[[/mark]]
[[mark h cur=3]]app.UseHttpsRedirection();[[/mark]]

[[mark r cur=4]]app.UseRouting();[[/mark]]

[[mark a cur=5]]app.UseAuthentication();
app.UseAuthorization();[[/mark]]

[[mark m cur=6]]app.MapControllers();[[/mark]]`;
const STAGES = [
  ['Exception handler', 'Use · wraps everything', 2],
  ['HTTPS redirection', 'Use · http → https', 3],
  ['Routing', 'Use · selects the endpoint', 4],
  ['Authentication', 'Use · who is the user?', 5],
  ['Authorization', 'Use · is it allowed?', 5],
  ['Endpoint', 'Map · the action executes', 6],
] as const;

const pipelineOrder: Slide = {
  id: 'pipeline-order',
  title: 'A real pipeline, in order',
  subtitle: 'Use adds middleware; Map adds endpoints that run at the end.',
  minutes: 2,
  steps: [
    'A typical pipeline in Program.cs.',
    'Exception handling first, so it wraps everything downstream.',
    'HTTPS redirection: plain-http requests get a redirect.',
    'Routing selects the endpoint, but does not run it yet.',
    'Authentication, then authorization, using the selected endpoint\'s metadata.',
    'MapControllers adds the endpoints; the selected one executes at the end.',
    'The request flows down in registration order.',
    'The response flows back up in reverse order.',
  ],
  notes: {
    explain: 'Read the code top to bottom, matching each line to a box. Use... calls add middleware. Map... calls add endpoints to routing; they do not add a pipeline step of their own in the same way. Routing chooses the endpoint early, so later middleware (authorization especially) can read its metadata, such as [Authorize]. The chosen endpoint executes at the end of the pipeline.',
    points: [
      'Recommended order from the docs: exception handler, HSTS, HTTPS redirection, static files, routing, CORS, authentication, authorization, custom middleware, endpoints.',
      'Order matters: authorization before routing would not know which endpoint, and so which policy, applies.',
      'Authentication must come before authorization: you cannot decide permissions for an unknown user.',
      'WebApplication adds some middleware automatically: routing and endpoint execution, the developer exception page in Development, and authentication/authorization when their services are registered. Call them explicitly to control the order.',
      'Not every app has every box. A minimal internal API may have only routing and endpoints.',
      'Demo step 5 (45 s): show the pipeline in MyApp.Api\'s Program.cs; move UseAuthorization above UseRouting and discuss why that is wrong.',
    ],
    example: 'A team adds CORS after authorization; browser preflight requests are rejected before CORS can answer. Moving one line fixes it.',
    clarify: 'Routing and endpoint execution are two separate moments: routing selects, the endpoint executes later. Middleware in between can see which endpoint was chosen.',
    time: '2 min: 15s per box, 30s on the two directions.',
    transition: 'Because the pipeline is nested, a middleware can stop a request, or catch what fails below it.',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 600, h: 400, file: 'Program.cs', lang: 'csharp', src: PIPE, step: 1 })];
    STAGES.forEach(([title, sub, step], i) => {
      items.push(node({ id: `p${i}`, x: 720, y: i * 84, w: 600, h: 68, cls: `band${i === 5 ? ' violet' : ''}`, title, sub, step: 1, cur: String(step) }));
    });
    items.push(
      edge({ id: 'dn', from: [690, 0], to: [690, 488], step: 7, cls: 'accent', label: 'request', lx: -62, ly: 220 }),
      packet({ edge: 'dn', step: 7 }),
      edge({ id: 'up', from: [1350, 488], to: [1350, 0], step: 8, label: 'response', lx: 66, ly: 220 }),
      packet({ edge: 'up', step: 8 }),
    );
    return canvas(items) + support(
      { html: '<b>Use</b> adds middleware. <b>Map</b> adds endpoints. Routing selects; the endpoint executes last.', until: 7 },
      { html: 'Down in registration order, back up in reverse. Order is a design decision.', step: 7 },
    );
  },
};

const PIPE4 = [['Exception handler', ''], ['Authentication', ''], ['Authorization', ''], ['Endpoint', 'violet']];

const shortCircuit: Slide = {
  id: 'short-circuit',
  title: 'Stopping early, catching late',
  subtitle: 'A middleware can end the request, or handle what fails below it.',
  minutes: 1.5,
  steps: [
    'Scenario 1: an anonymous request to a protected endpoint.',
    'Authorization rejects it and writes the response without calling next.',
    'The endpoint never runs; the response goes back up.',
    'Scenario 2: the endpoint throws an exception.',
    'The exception travels back up through the middleware.',
    'The exception handler, registered first, catches it and returns a 500.',
    'Why exception handling goes early: it can only observe what runs after it.',
  ],
  notes: {
    explain: 'Two consequences of nesting. First, short-circuiting: authorization decides the request is not allowed, writes the response and does not call next, so nothing downstream runs. Second, exception handling: an exception thrown in the endpoint unwinds back up through each await next(); the exception handler, being outermost, catches it and turns it into a proper error response.',
    points: [
      'Short-circuiting middleware: authorization, static files, UseHealthChecks, rate limiting, CORS preflight. (MapHealthChecks, used in Chapter 5, is an endpoint instead.)',
      'Rejected requests cost little: no controller is created, no database is touched.',
      'Which status code depends on the scheme: JWT bearer gives 401 (not authenticated) or 403 (not allowed); cookie authentication redirects to a login or access-denied page instead.',
      'UseExceptionHandler catches exceptions from everything registered after it and re-executes the request to an error path or handler, often returning ProblemDetails. The parameterless form shown needs builder.Services.AddProblemDetails() (or an IExceptionHandler); UseExceptionHandler("/error") instead needs a matching /error endpoint.',
      'An exception thrown in middleware registered before the handler is not caught by it.',
      'In Development, WebApplication shows the developer exception page by default.',
    ],
    example: 'A bug in ProductService throws NullReferenceException. Without an exception handler the client gets an empty 500 response (in Development, the developer exception page); with it, a consistent JSON error body and a logged stack trace.',
    clarify: 'Short-circuiting is not an error. Returning early is normal behavior for many middleware.',
    time: '1.5 min: 40s each scenario, 10s on order.',
    transition: 'Authentication and authorization keep appearing together. They answer two different questions.',
  },
  render: () => {
    const items = [
      text({ x: 0, y: 0, cls: 'lane', html: 'Not allowed', step: 1 }),
      text({ x: 760, y: 0, cls: 'lane', html: 'Endpoint throws', step: 4 }),
    ];
    PIPE4.forEach(([title, cls], i) => {
      const y = 40 + i * 96;
      items.push(
        node({ id: `l${i}`, x: 0, y, w: 440, h: 68, cls: `band ${cls}`, title, step: 1, cur: i === 2 ? '2' : null, dim: i === 3 ? '2-3' : null }),
        node({ id: `r${i}`, x: 760, y, w: 440, h: 68, cls: `band ${cls}`, title, step: 4, cur: i === 0 ? '6' : i === 3 ? '4' : null }),
      );
      if (i && i < 3) items.push(edge({ id: `ld${i}`, from: `l${i - 1}.b`, to: `l${i}.t`, step: 1, cls: 'accent' }), packet({ edge: `ld${i}`, step: 1, d: i * 300 }));
      if (i) items.push(edge({ id: `rd${i}`, from: `r${i - 1}.b`, to: `r${i}.t`, step: 4, cls: 'accent' }), packet({ edge: `rd${i}`, step: 4, d: i * 250 }));
    });
    items.push(
      edge({ from: 'l2.b', to: 'l3.t', step: 1, cls: 'dashed', dim: '2-3' }),
      edge({ id: 'lu', from: [460, 266], via: [[500, 266], [500, 74]], to: [460, 74], step: 3 }), packet({ edge: 'lu', step: 3 }),
      text({ x: 520, y: 150, cls: 'pill accent', html: '401 / 403', step: 2 }),
      edge({ id: 'ru', from: [1220, 362], via: [[1260, 362], [1260, 74]], to: [1220, 74], step: 5, cls: 'accent', label: 'exception', lx: 70, ly: 0 }), packet({ edge: 'ru', step: 5 }),
      text({ x: 1240, y: 20, cls: 'pill accent', html: '500', step: 6 }),
      text({ x: 0, y: 440, w: 1440, html: 'Exception handling goes <b>early</b>: it can only observe what runs <b>after</b> it.', step: 7 }),
    );
    return canvas(items) + support('Middleware can end a request early. Outer middleware sees failures from inner ones.');
  },
};

const AUTH = `[[mark at cur=3]][Authorize(Roles = "Admin")][[/mark]]
[HttpDelete("{id:int}")]
public IActionResult Delete(int id) => NoContent();`;

const authnAuthz: Slide = {
  id: 'authn-vs-authz',
  title: 'Authentication vs authorization',
  subtitle: 'Who are you? Then: are you allowed?',
  minutes: 1,
  steps: [
    'Authentication: who is making this request?',
    'Authorization: is this user allowed to do this?',
    'An endpoint states its requirement, for example an Admin role.',
    'Typical failures: unknown user, or a known user without permission.',
    'Authentication runs first: permissions need an identity.',
  ],
  notes: {
    explain: 'Two middleware, two questions. Authentication reads credentials (a bearer token, a cookie) and builds the user: HttpContext.User with claims. Authorization compares that user against the endpoint\'s requirements, such as [Authorize(Roles = "Admin")] or a named policy.',
    points: [
      'Authentication establishes identity. It does not reject requests by itself; an anonymous user is still a valid result.',
      'Authorization decides access based on the endpoint metadata selected by routing.',
      'With JWT bearer: no or invalid token on a protected endpoint gives 401; a valid token without the role gives 403.',
      'With cookie authentication the defaults are redirects to login or access-denied pages instead of 401/403.',
      'The names are confusingly similar; HTTP even calls the "not authenticated" status 401 Unauthorized.',
    ],
    example: 'A frontend sends Authorization: Bearer <token>. Authentication validates the token and reads claims (sub, roles). Authorization checks the Admin role for DELETE /api/products/42.',
    clarify: 'Authentication is not login. Login is how a user gets credentials, often from an identity provider; authentication middleware only validates credentials on each request.',
    time: '1 min.',
    transition: 'Routing has come up in every slide. How does it pick the endpoint?',
  },
  render: () => canvas([
    node({ x: 0, y: 0, w: 700, h: 200, cls: 'panel', step: 1, cur: '1', html: '<b>Authentication · who are you?</b><div class="row"><code>reads</code>bearer token, cookie</div><div class="row"><code>builds</code>HttpContext.User with claims</div><div class="row"><code>fails</code>unknown user → 401 (JWT)</div>' }),
    node({ x: 740, y: 0, w: 700, h: 200, cls: 'panel', step: 2, cur: '2', html: '<b>Authorization · are you allowed?</b><div class="row"><code>reads</code>endpoint requirements</div><div class="row"><code>checks</code>roles, claims, policies</div><div class="row"><code>fails</code>known but not allowed → 403</div>' }),
    code({ x: 0, y: 240, w: 860, h: 190, file: 'ProductsController.cs', lang: 'csharp', src: AUTH, step: 3 }),
    text({ x: 900, y: 260, cls: 'pill accent', html: '401 · who are you?', step: 4 }),
    text({ x: 900, y: 320, cls: 'pill', html: '403 · not allowed', step: 4 }),
    text({ x: 900, y: 390, w: 540, html: 'Order: <b>authentication</b>, then <b>authorization</b>.', step: 5 }),
  ]) + support('Identity first, permission second. Status codes depend on the authentication scheme.'),
};

export const section: Section = {
  id: 'middleware-pipeline', title: 'The Middleware Pipeline', minutes: 8, slides: [whatIsMiddleware, trace, pipelineOrder, shortCircuit, authnAuthz],
};
