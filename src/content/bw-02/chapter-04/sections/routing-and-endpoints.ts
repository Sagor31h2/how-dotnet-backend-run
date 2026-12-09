import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, text, code, button, raw, canvas, support } = Diagram;

const REQ = `[[mark m cur=1,4]]GET[[/mark]] [[mark p cur=1-3]]/api/products/42[[/mark]] HTTP/1.1
Host: localhost:5000
Accept: application/json`;
const ROUTES = [
  ['GET', '/api/products', 'GetAll'],
  ['GET', '/api/products/{id:int}', 'GetById'],
  ['POST', '/api/products', 'Create'],
  ['GET', '/health', 'health check'],
];

const routeMatching: Slide = {
  id: 'route-matching',
  title: 'How routing picks an endpoint',
  subtitle: 'Method plus path, matched against route templates.',
  minutes: 2,
  steps: [
    'The request: method GET, path /api/products/42.',
    'Routing compares the path with every endpoint\'s route template.',
    'Template /api/products/{id:int}: 42 fills {id}, and the int constraint passes.',
    'The method matches too: GetById is selected.',
    'Route values go to the endpoint: id = 42.',
    '/api/products/abc fails the int constraint: no endpoint, 404.',
  ],
  notes: {
    explain: 'At startup, MapControllers and MapGet register endpoints, each with a route template and HTTP method metadata. At request time, the routing middleware matches the path against the templates, checks constraints and the method, and selects the best endpoint. Route parameters like {id} become route values the endpoint can bind to.',
    points: [
      'Route template: literal segments (api, products) and parameters in braces ({id}).',
      'Constraints such as :int, :guid, :min(1) restrict what a parameter may match. They are for disambiguation, not input validation.',
      'Matching is case-insensitive: /API/Products/42 matches too.',
      'HTTP method is part of the match: POST /api/products/42 does not match GetById.',
      'No match: 404. Path matches but method does not: 405 Method Not Allowed.',
      'Routing selects; the endpoint executes later, at the end of the pipeline.',
      'Demo step 5 (30 s): curl /api/products/42, then /api/products/abc, compare 200 and 404.',
    ],
    example: 'Frontend routers (React Router, Vue Router) do the same job on the client: match a path pattern like /products/:id and extract parameters.',
    clarify: 'Routing does not run your code. It only decides which endpoint will run.',
    time: '2 min: 20s the request, 60s the matching, 40s route values and 404.',
    transition: 'The selected endpoint was a controller action. Here it is, next to the Minimal API version.',
  },
  render: () => {
    const items = [code({ x: 0, y: 0, w: 640, h: 190, file: 'request', lang: 'http', src: REQ, step: 1 })];
    ROUTES.forEach(([m, t, a], i) => {
      const hit = i === 1;
      items.push(node({
        x: 700, y: i * 82, w: 740, h: 68, cls: 'band mono', step: 2, d: i * 120, cur: hit ? '3-5' : null, dim: hit ? null : '3-6',
        html: `<b style="font-size:22px">${m}  ${t}</b><span class="sub">${a}</span>`,
      }));
    });
    items.push(
      node({ x: 700, y: 360, w: 740, h: 80, cls: 'mono', title: 'route values: id = 42', step: 5, cur: '5' }),
      node({ x: 0, y: 230, w: 640, h: 210, cls: 'panel', step: 3, html: '<b>Template match</b><div class="row"><code>api</code>literal ✓</div><div class="row"><code>products</code>literal ✓</div><div class="row"><code>{id:int}</code>42 is an int ✓</div>' }),
      text({ x: 0, y: 470, w: 1440, html: '<b>/api/products/abc</b>: the int constraint fails, no endpoint matches → <b>404</b>.', step: 6 }),
    );
    return canvas(items) + support('Routing matches method + path to a template and extracts route values.');
  },
};

const CONTROLLER = `[[mark a cur=1]][ApiController]
[Route("api/[controller]")][[/mark]]
public class ProductsController : ControllerBase
{
    [[mark g cur=1]][HttpGet("{id:int}")][[/mark]]
    public async Task<IActionResult> GetById(int id)
    {
        var product = await _productService.GetByIdAsync(id);
        return [[mark ok cur=2]]product is null ? NotFound() : Ok(product)[[/mark]];
    }
}`;
const MINIMAL = `[[mark g cur=3]]app.MapGet("/api/products/{id:int}",[[/mark]]
    async (int id, IProductService service) =>
        await service.GetByIdAsync(id) is { } product
            [[mark ok cur=3]]? Results.Ok(product)
            : Results.NotFound()[[/mark]]);`;
const CMP = [
  ['Controller and action structure', 'Route handlers (lambdas or methods)'],
  ['Attribute routing is common', 'Routes mapped in Program.cs'],
  ['Structured, feature-rich APIs', 'Concise endpoint definitions'],
  ['MVC filters and features', 'Endpoint filters, route groups'],
];
const tabSteps = ['ctl', 'ctl', 'ctl', 'min', 'min', 'min'];

const controllersVsMinimal: Slide = {
  id: 'controllers-vs-minimal',
  title: 'Controllers and Minimal APIs',
  subtitle: 'Two ways to write the same endpoint, on the same pipeline.',
  minutes: 2,
  steps: [
    'Controller: [Route("api/[controller]")] plus [HttpGet("{id:int}")] gives api/products/{id:int}.',
    'The action awaits the service: Ok(product) is a 200 with a JSON body, NotFound() a 404.',
    'Minimal API: the same route and responses, mapped in Program.cs. The service arrives as a handler parameter.',
    'How the two styles compare.',
    'Both are endpoints in the same routing and middleware pipeline.',
  ],
  notes: {
    explain: 'The same endpoint, two styles. A controller groups actions in a class; attribute routes combine: the [controller] token becomes "Products" (routing is case-insensitive). A Minimal API maps a route to a handler directly in Program.cs. Underneath, both become endpoints that the same routing and middleware pipeline selects and executes.',
    points: [
      '[ApiController] turns on API behaviors: attribute routing required, automatic 400 on invalid models, binding source inference.',
      'Ok(product) and Results.Ok(product) both serialize the object to JSON with System.Text.Json: {"id":42,"name":"Laptop"} (camelCase by default).',
      'The controller gets IProductService through its constructor (previous section); a Minimal API handler simply lists it as a parameter and DI supplies it.',
      'Controllers: good for larger APIs with shared filters, conventions and many related actions.',
      'Minimal APIs: less ceremony; route groups (MapGroup) and endpoint filters give structure when the API grows.',
      'Both are fully supported in .NET 10. Mixing them in one app is fine.',
      'Demo step 5 (45 s): add the MapGet version next to the controller with a different path and call both.',
    ],
    example: 'A small internal service with five endpoints often fits Minimal APIs in Program.cs. A public API with fifty endpoints, versioning and shared filters often uses controllers or MapGroup-organized Minimal APIs.',
    clarify: 'Minimal APIs are not "less capable" or "only for demos", and controllers are not legacy. They are two programming models over the same core.',
    time: '2 min: 50s controller, 30s minimal, 40s comparison.',
    transition: 'So far the input was just an id in the URL. What about a JSON body?',
  },
  onStep: (el, step, setView) => setView(el, 'tab', tabSteps[step]),
  render: () => {
    const cols = 'grid-template-columns:1fr 1fr;gap:0 20px;font-size:21px';
    const table = '<div class="cmp" style="left:920px;width:520px">'
      + `<div class="row head" data-step="4" style="${cols}"><span>Controllers</span><span class="r">Minimal APIs</span></div>`
      + CMP.map(([l, r], i) => `<div class="row" data-step="4" style="${cols};--d:${i * 120}ms"><span class="l">${l}</span><span class="r">${r}</span></div>`).join('')
      + '</div>';
    return canvas([
      button({ x: 0, y: 0, w: 220, h: 48, label: 'Controller', set: 'tab:ctl', cls: 'tab', step: 1 }),
      button({ x: 236, y: 0, w: 220, h: 48, label: 'Minimal API', set: 'tab:min', cls: 'tab', step: 1 }),
      code({
        x: 0, y: 56, w: 880, h: 464, step: 1,
        variants: [
          { show: 'tab:ctl', file: 'Controllers/ProductsController.cs', lang: 'csharp', src: CONTROLLER },
          { show: 'tab:min', file: 'Program.cs', lang: 'csharp', src: MINIMAL },
        ],
      }),
      raw({ html: table }),
      text({ x: 920, y: 400, w: 520, html: 'Both are <b>endpoints</b> on the same routing and middleware pipeline.', step: 5 }),
    ]) + support('Choose a style per project. The request lifecycle is the same.');
  },
};

const POST = `POST /api/products HTTP/1.1
Content-Type: application/json

{ "name": "Laptop", "price": 999 }`;
const BIND = `public record CreateProductRequest(
    [[mark v cur=3,5]][Required][[/mark]] string Name,
    [[mark v2 cur=3,5]][Range(0.01, 100000)][[/mark]] decimal Price);

[HttpPost]
public IActionResult Create([[mark b cur=2]]CreateProductRequest request[[/mark]])
{
    return [[mark c cur=4]]Created("/api/products/1", request)[[/mark]];
}`;
const FLOW = [['Model binding', 'JSON body → record', 2], ['Validation', 'attributes checked', 3], ['Action runs', 'request is valid', 4], ['201 Created', 'Location header + body', 4]] as const;

const modelBinding: Slide = {
  id: 'model-binding',
  title: 'Model binding and validation',
  subtitle: 'From an HTTP body to a typed, checked C# object.',
  minutes: 2,
  steps: [
    'A POST request with a JSON body.',
    'Model binding: the body is deserialized into CreateProductRequest.',
    'Validation: [Required] and [Range] are checked.',
    'Valid: the action runs and returns 201 Created.',
    'Invalid, for example a price of 0: [ApiController] returns 400 and the action never runs.',
    'Minimal APIs bind the same sources; .NET 10 adds built-in validation with AddValidation().',
  ],
  notes: {
    explain: 'Model binding fills action parameters from the request: route values, query string, headers, form or body. With [ApiController], a complex type like CreateProductRequest is read from the JSON body. Validation then checks data annotations. If validation fails, [ApiController] answers 400 with a ValidationProblemDetails body before your action runs.',
    points: [
      'Binding sources: [FromRoute], [FromQuery], [FromBody], [FromHeader], [FromForm], [FromServices]. [ApiController] infers most of them.',
      'Simple types (int id) come from route or query; complex types come from the body.',
      'JSON property names match case-insensitively by default: "name" binds to Name.',
      'Validation attributes: [Required], [Range], [StringLength], [EmailAddress]; or IValidatableObject for custom rules.',
      'Automatic 400 uses ValidationProblemDetails: field names and error messages in a standard JSON shape.',
      'Minimal APIs: parameters bind from route, query and body too. .NET 10 added builder.Services.AddValidation() for data-annotation validation.',
      'Created(...) returns 201 with a Location header pointing at the new resource.',
    ],
    example: 'POST with { "name": "", "price": 0 } returns 400 with errors for Name and Price; the frontend can map them straight onto form fields.',
    clarify: 'Binding is not validation. Binding converts data; validation checks rules. A request can bind successfully and still be invalid.',
    time: '2 min: 30s request, 40s binding, 50s validation and results.',
    transition: 'We have every piece. Let us follow one request from the client to the database and back.',
  },
  render: () => {
    const items = [
      code({ x: 0, y: 0, w: 820, h: 400, file: 'ProductsController.cs', lang: 'csharp', src: BIND, step: 1 }),
      code({ x: 860, y: 0, w: 580, h: 224, file: 'request', lang: 'http', src: POST, step: 1 }),
    ];
    FLOW.forEach(([title, sub, step], i) => items.push(node({ x: 860, y: 250 + i * 64, w: 580, h: 54, cls: 'band', title, sub, step, cur: String(step), dim: i >= 2 ? '5' : null })));
    items.push(
      node({ x: 0, y: 416, w: 420, h: 104, cls: 'notice', step: 5, html: '<b>400 Bad Request</b><span class="sub">ValidationProblemDetails · action skipped</span>' }),
      text({ x: 460, y: 420, w: 360, html: '<b>Minimal APIs:</b> same binding sources; validation with <b>AddValidation()</b> in .NET 10.', step: 6 }),
    );
    return canvas(items) + support('Binding converts the request into objects; validation checks them before your code runs.');
  },
};

export const section: Section = {
  id: 'routing-and-endpoints', title: 'Routing, Controllers and Minimal APIs', minutes: 6, slides: [routeMatching, controllersVsMinimal, modelBinding],
};
