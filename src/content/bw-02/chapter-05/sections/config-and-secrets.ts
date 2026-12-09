import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, canvas, support } = Diagram;

const JSON_SRC = `{
  "ConnectionStrings": {
    [[mark d cur=2]]"Default": "Host=localhost;Database=myapp"[[/mark]]
  },
  "Logging": { "LogLevel": { "Default": "Information" } }
}`;
const ENV_VAR = 'ConnectionStrings[[mark u cur=4]]__[[/mark]]Default="Host=db;Database=myapp"';
const READ = `var connStr = builder.Configuration
    .GetConnectionString("Default");`;
// Top = highest priority.
const PROVIDERS: [string, string][] = [
  ['Command-line arguments', 'one run'],
  ['Environment variables', 'set by the platform'],
  ['User Secrets', 'Development only'],
  ['appsettings.{Env}.json', 'per environment'],
  ['appsettings.json', 'base defaults'],
];

const configLayers: Slide = {
  id: 'config-layers',
  title: 'Configuration: layers that override',
  subtitle: 'Many providers, one merged view. Later providers win.',
  minutes: 2,
  steps: [
    'Five default providers, lowest priority at the bottom.',
    'appsettings.json supplies a default: Host=localhost.',
    'In the deployed container, an environment variable sets the same key.',
    'Double underscore means a nested key: ConnectionStrings__Default is ConnectionStrings:Default.',
    'The app reads one value. The environment variable wins: Host=db.',
  ],
  notes: {
    explain: 'Configuration in ASP.NET Core is a merged set of key-value pairs from several providers. Each provider can supply the same key; the one added later wins. That is why a JSON file can hold safe defaults and the deployment can override a single value with an environment variable, without changing the image.',
    points: [
      'Default order, lowest to highest: appsettings.json, appsettings.{Environment}.json, User Secrets (Development only), environment variables, command-line arguments.',
      'Keys are flattened with colons: ConnectionStrings:Default, Logging:LogLevel:Default.',
      'Colons do not work in environment variable names on every platform, so __ is used and converted to : automatically.',
      'Environment-specific JSON files are good for non-secret differences: log levels, feature flags, timeouts.',
      'Environment variables are how most platforms (containers, App Service, Kubernetes) pass settings to an app.',
      'Variables prefixed ASPNETCORE_ or DOTNET_ also feed host configuration (for example the environment name).',
      'Demo (45 s): read the value in MyApp.Api with IConfiguration, run once normally, once with the variable set, and print both results.',
    ],
    example: 'Same image in staging and production: staging sets ConnectionStrings__Default to the staging database, production to the production database. The JSON default only ever points at localhost.',
    clarify: 'Later wins per key, not per file. An environment variable that sets one key does not replace the rest of appsettings.json.',
    time: '2 min: 20s the stack, 60s the override walk-through, 40s reading it in code.',
    transition: 'A connection string often contains a password. Where should that live?',
  },
  render: () => {
    const items = [
      text({ x: 840, y: 0, cls: 'lane', html: 'Higher priority ↑', step: 1 }),
      ...PROVIDERS.map(([title, sub], i) => node({ x: 840, y: 36 + i * 60, w: 600, h: 50, cls: 'band sm', title, sub, step: 1, d: (4 - i) * 120, cur: i === 4 ? '2' : i === 1 ? '3-5' : null })),
      code({ x: 0, y: 0, w: 800, h: 291, file: 'appsettings.json', lang: 'json', src: JSON_SRC, step: 2 }),
      code({ x: 0, y: 312, w: 800, h: 117, file: 'container environment', lang: 'term', src: ENV_VAR, step: 3 }),
      code({ x: 840, y: 344, w: 600, h: 150, file: 'Program.cs', lang: 'csharp', src: READ, step: 5 }),
      text({ x: 0, y: 456, w: 800, html: 'Result: <b>"Host=db;Database=myapp"</b> — the environment variable wins.', step: 5 }),
    ];
    return canvas(items) + support('Defaults in JSON, overrides from the environment. Same image, different settings.');
  },
};

const BAD = `// ✗ now in Git history, forever
var apiKey = "my-super-secret-api-key";`;
const USER_SECRETS = `$ dotnet user-secrets init
$ dotnet user-secrets set "Payments:ApiKey" "dev-value"`;
const KINDS = ['database passwords', 'API keys', 'OAuth client secrets', 'signing keys', 'third-party credentials'];
const KIND_AT = [{ x: 0, y: 168 }, { x: 278, y: 168 }, { x: 440, y: 168 }, { x: 0, y: 222 }, { x: 206, y: 222 }];

const secrets: Slide = {
  id: 'secrets',
  title: 'Secrets do not belong in code',
  subtitle: 'Local convenience for development, a real store for production.',
  minutes: 2,
  steps: [
    'A secret in source code is a secret in every clone, fork and backup.',
    'What counts as a secret.',
    'Development: User Secrets keeps values outside the repository.',
    'On the developer machine: plain JSON in the user profile, loaded in Development only.',
    'Production: a secret manager supplies the value at runtime.',
    'Environment variables deliver a secret. They do not protect it.',
  ],
  notes: {
    explain: 'Once a secret is committed, it is in the Git history forever, in every clone and every CI log that prints it. The rule is simple: no production secret in source control. For local work, .NET User Secrets keeps values out of the project folder. For production, use a secret-management system and let the platform hand the value to the app at runtime.',
    points: [
      'Secrets: database passwords, API keys, OAuth client secrets, signing keys, third-party service credentials.',
      'dotnet user-secrets init adds a UserSecretsId to the .csproj; set stores the value in secrets.json in your user profile (~/.microsoft/usersecrets/<id>/ on Linux and macOS, %APPDATA%\\Microsoft\\UserSecrets\\<id>\\ on Windows).',
      'User Secrets is not encrypted and is not a production store. It only stops secrets ending up in the repository.',
      'It is loaded only when the environment is Development, and the app reads it through IConfiguration like any other key: Configuration["Payments:ApiKey"].',
      'Production options depend on the platform: a cloud secret manager, or secrets managed by the orchestrator. Access is controlled, audited and rotatable.',
      'The platform usually delivers the secret as an environment variable or a mounted file. Anyone who can read the process environment can read it, so access to the host still matters.',
      'Demo (40 s): run dotnet user-secrets set with the placeholder value and print the key from IConfiguration. Never show a real credential on screen.',
    ],
    example: 'A leaked cloud key pushed to a public repository is usually found by automated scanners within minutes. Rotating it is the only fix; deleting the commit does not help because clones already exist.',
    clarify: '"We use environment variables, so our secrets are secure" is a common mistake. Environment variables are a delivery mechanism; the security comes from where the value is stored and who can read it.',
    time: '2 min: 25s the bad code, 15s the list, 45s development, 35s production.',
    transition: 'Configuration and secrets come from outside the app. Next: packaging the app itself so it runs the same everywhere.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 780, h: 150, file: 'Program.cs', lang: 'csharp', src: BAD, step: 1 }),
    ...KINDS.map((k, i) => text({ ...KIND_AT[i], cls: 'pill', html: k, step: 2, d: i * 100 })),
    code({ x: 0, y: 284, w: 780, h: 153, file: 'terminal', lang: 'term', src: USER_SECRETS, step: 3 }),
    text({ x: 820, y: 0, cls: 'lane', html: 'Development', step: 4 }),
    node({ id: 'dm', x: 820, y: 36, w: 290, h: 90, title: 'Developer machine', step: 4 }),
    node({ id: 'us', x: 820, y: 176, w: 290, h: 100, cls: 'dashed', title: 'User Secrets', sub: 'plain JSON, not in repo', step: 4 }),
    node({ id: 'a1', x: 820, y: 326, w: 290, h: 80, title: 'MyApp.Api', sub: 'Development', step: 4 }),
    edge({ from: 'dm.b', to: 'us.t', step: 4 }), edge({ from: 'us.b', to: 'a1.t', step: 4 }),
    text({ x: 1150, y: 0, cls: 'lane', html: 'Production', step: 5 }),
    node({ id: 'sm', x: 1150, y: 36, w: 290, h: 90, cls: 'violet', title: 'Secret manager', sub: 'access-controlled', step: 5, cur: '5' }),
    node({ id: 'pf', x: 1150, y: 176, w: 290, h: 100, title: 'Platform', sub: 'injects at runtime', step: 5 }),
    node({ id: 'a2', x: 1150, y: 326, w: 290, h: 80, title: 'MyApp.Api', sub: 'Production', step: 5 }),
    edge({ from: 'sm.b', to: 'pf.t', step: 5, cls: 'accent' }), edge({ from: 'pf.b', to: 'a2.t', step: 5, cls: 'accent' }),
    text({ x: 0, y: 456, w: 1440, html: '<b>Environment variables deliver a secret.</b> They do not protect it: storage and access control do.', step: 6 }),
  ]) + support('Never commit production secrets. User Secrets for development, a secret manager for production.'),
};

export const section: Section = {
  id: 'config-and-secrets', title: 'Configuration and Secrets', minutes: 4, slides: [configLayers, secrets],
};
