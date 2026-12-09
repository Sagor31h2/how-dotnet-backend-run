import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, text, code, raw, canvas, support } = Diagram;

const RUN = `$ dotnet run
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5000
info: Microsoft.Hosting.Lifetime[0]
      Hosting environment: Development`;
const DIFF: [string, string][] = [
  ['Local machine', 'Server or cloud infrastructure'],
  ['Developer configuration', 'Environment-specific configuration'],
  ['Local database', 'Managed production database'],
  ['Debugging enabled', 'Controlled diagnostics'],
  ['Local logs', 'Centralized logging'],
  ['Manual dotnet run', 'Automated deployment'],
  ['One developer', 'Real user traffic'],
];
const NEEDS = ['reliability', 'security', 'scalability', 'observability'];

const laptop: Slide = {
  id: 'works-on-my-laptop',
  title: 'It works on my laptop',
  subtitle: 'Same API, different world: what changes on the way to real users.',
  minutes: 1.5,
  steps: [
    'MyApp.Api runs locally with dotnet run.',
    'Where it runs, how it is configured, which database, how much debugging.',
    'Where logs go, how it starts, who calls it.',
    'The code can stay the same. Configuration and infrastructure change.',
    'Production adds four requirements: reliability, security, scalability, observability.',
  ],
  notes: {
    explain: 'Open with the familiar moment: dotnet run, the API answers, everything is fine. Then ask what has to change for real users. Walk the table row by row. The punchline is that the application code barely changes; what changes is everything around it: configuration, infrastructure and how it is operated.',
    points: [
      'dotnet run is a development tool: it builds and starts the app with the launch profile from Properties/launchSettings.json.',
      'In production nobody types dotnet run; a pipeline builds an artifact and a platform starts it.',
      'Configuration differs per environment: connection strings, log levels, feature flags, URLs of other services.',
      'Diagnostics: the developer exception page is for Development; production returns safe error responses and logs the details.',
      'Logs on a laptop go to the console you are watching. In production many instances write logs that must be collected centrally.',
      'Production requirements: reliability (keeps running), security (secrets, least privilege), scalability (more instances), observability (you can see what it does).',
      'Demo (30 s): dotnet run in MyApp.Api, point at "Hosting environment: Development" in the output.',
    ],
    example: 'A frontend team knows this already: npm run dev serves unminified code with hot reload; the production build is optimized, served by a CDN, with different API URLs. Same source, different environment.',
    clarify: '"Production" is not a different version of the code. It is the same build, configured for and running on different infrastructure.',
    time: '1.5 min: 20s the demo, 50s the table, 20s the four requirements.',
    transition: 'How does the app itself know which environment it is in?',
  },
  render: () => {
    const cols = 'grid-template-columns:1fr 1fr;gap:0 24px;min-height:50px;font-size:22px';
    const table = '<div class="cmp" style="left:680px;width:760px">'
      + `<div class="row head" data-step="2" style="${cols}"><span>Development</span><span class="r">Production</span></div>`
      + DIFF.map(([l, r], i) => `<div class="row" data-step="${i < 4 ? 2 : 3}" style="${cols};--d:${(i % 4) * 100}ms"><span class="l">${l}</span><span class="r">${r}</span></div>`).join('')
      + '</div>';
    return canvas([
      code({ x: 0, y: 0, w: 640, h: 263, file: 'terminal', lang: 'term', src: RUN, step: 1 }),
      raw({ html: table }),
      node({ x: 0, y: 300, w: 640, h: 110, cls: 'notice', step: 4, html: '<b>Same code, different environment</b><span class="sub">Configuration and infrastructure change; the code does not.</span>' }),
      ...NEEDS.map((n, i) => text({ x: [0, 186, 350, 534][i], y: 450, cls: 'pill accent', html: n, step: 5, d: i * 100 })),
    ]) + support('Development optimizes for the developer. Production optimizes for users and operators.');
  },
};

const ENV_CODE = `var builder = WebApplication.CreateBuilder(args);
var environment = builder.Environment.EnvironmentName;
Console.WriteLine($"Environment: {environment}");`;
const ENV_RUN = `[[mark d cur=3]]$ dotnet run
Environment: Development[[/mark]]
[[mark p cur=4]]$ dotnet run -e ASPNETCORE_ENVIRONMENT=Production
Environment: Production[[/mark]]`;
const ENVS: [string, string][] = [['Development', 'local work, detailed errors'], ['Staging', 'production-like rehearsal'], ['Production', 'real users · the default']];

const environments: Slide = {
  id: 'environments',
  title: 'How the app knows its environment',
  subtitle: 'One variable, read at startup: ASPNETCORE_ENVIRONMENT.',
  minutes: 1.5,
  steps: [
    'builder.Environment.EnvironmentName tells the app where it is running.',
    'Development, Staging and Production are the common names.',
    'dotnet run uses launchSettings.json, which sets Development.',
    'Set ASPNETCORE_ENVIRONMENT for the run: now it is Production.',
    'Nothing set at all? ASP.NET Core assumes Production.',
    'The name changes behavior. It does not deploy anything.',
  ],
  notes: {
    explain: 'The environment is just a name the host reads at startup, mostly from ASPNETCORE_ENVIRONMENT. The app uses it to pick appsettings.{Environment}.json, to decide whether to load User Secrets, and in code checks like app.Environment.IsDevelopment(). If nothing sets it, the default is Production: the safe choice.',
    points: [
      'Development, Staging and Production have helpers (IsDevelopment, IsStaging, IsProduction). Any other name is allowed too.',
      'dotnet run applies the launch profile in Properties/launchSettings.json, which normally sets ASPNETCORE_ENVIRONMENT=Development.',
      'Launch-profile values override variables already set in your shell. So "ASPNETCORE_ENVIRONMENT=Production dotnet run" still shows Development if the profile sets it.',
      'Two reliable ways: dotnet run -e ASPNETCORE_ENVIRONMENT=Production (SDK 9.0.200 and later), or set the variable and use dotnet run --no-launch-profile.',
      'Deployed apps do not use launchSettings.json at all. The platform sets the variable: container env, App Service settings, Kubernetes manifest.',
      'DOTNET_ENVIRONMENT also exists and is used by non-web hosts. For web apps, set ASPNETCORE_ENVIRONMENT only.',
      'Demo (45 s): run MyApp.Api twice as on the slide; show the console line and that the developer exception page disappears in Production.',
    ],
    example: 'On Linux, outside dotnet run: ASPNETCORE_ENVIRONMENT=Production dotnet bin/Release/net10.0/MyApp.Api.dll prints "Environment: Production". There is no launch profile in the way.',
    clarify: 'Setting the environment to Production on a laptop gives you production behavior, not production infrastructure. No server, database or load balancer appears.',
    time: '1.5 min: 25s the code, 45s the two runs, 20s default and caution.',
    transition: 'The environment name decides which configuration is loaded. Let us look at configuration properly.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 820, h: 186, file: 'Program.cs', lang: 'csharp', src: ENV_CODE, step: 1 }),
    ...ENVS.map(([title, sub], i) => node({ x: 880, y: i * 64, w: 560, h: 54, cls: 'band sm', title, sub, step: 2, d: i * 120, cur: i === 0 ? '3' : i === 2 ? '4-5' : null })),
    code({ x: 0, y: 230, w: 820, h: 226, file: 'terminal', lang: 'term', src: ENV_RUN, step: 3 }),
    node({ x: 880, y: 236, w: 560, h: 104, cls: 'notice', step: 5, html: '<b>Not set? Production.</b><span class="sub">The safe default when nothing sets ASPNETCORE_ENVIRONMENT.</span>' }),
    text({ x: 880, y: 380, w: 560, html: 'The name changes <b>behavior</b>. It does not deploy anything or create servers.', step: 6 }),
  ]) + support('Same build, different environment name, different configuration and behavior.'),
};

export const section: Section = {
  id: 'dev-vs-prod', title: 'Development vs Production', minutes: 3, slides: [laptop, environments],
};
