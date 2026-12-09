import { Diagram } from '../../../../diagram.ts';
import type { Section, Slide } from '../../../../types.ts';

const { node, edge, text, code, packet, raw, canvas, support } = Diagram;

const row = (k: string, v: string, cur = '') => `<div class="row"${cur ? ` data-cur="${cur}"` : ''}><code>${k}</code>${v}</div>`;

const whyPackage: Slide = {
  id: 'why-package',
  title: 'Why package the application?',
  subtitle: '"Works on my machine" is not a deployment strategy.',
  minutes: 1,
  steps: [
    'The developer laptop: everything installed by hand.',
    'The server: different OS, different runtime setup, different files.',
    'An image packages the app with its runtime and OS libraries.',
    'The same artifact runs on every machine: build once, run anywhere.',
  ],
  notes: {
    explain: 'The laptop has the SDK, the right runtime version, OS libraries and settings that accumulated over months. The server has whatever someone installed. Every difference is a chance for "works on my machine". Packaging the app together with the runtime and the OS libraries it needs gives one artifact that behaves the same everywhere.',
    points: [
      'Typical drift: OS (macOS or Windows laptop, Linux server), .NET runtime patch version, native libraries such as ICU, file paths, time zones.',
      'Manual server setup is slow and hard to reproduce. Rebuilding the same server twice gives two slightly different servers.',
      'A container image contains the published app, the .NET runtime and a minimal Linux userland. It does not contain a kernel; containers share the host kernel.',
      'The artifact is built once in CI and the identical image moves through test, staging and production.',
      'Containers are not the only way (framework-dependent publish to a VM, App Service code deploy), but they are the most common portable unit today.',
    ],
    example: 'A team upgrades the laptop runtime to the latest patch while the server lags behind; a bug fixed in the runtime appears only in production. With an image, the runtime version is part of the artifact.',
    clarify: 'A container is not a virtual machine. It is an isolated process on the host, using the host\'s kernel. That is why it starts in seconds.',
    time: '1 min: 30s the two machines, 30s the image.',
    transition: 'Docker gives us the vocabulary and tools for this. Four words first.',
  },
  render: () => canvas([
    node({ x: 0, y: 0, w: 420, h: 250, cls: 'panel', step: 1, html: '<b>Developer laptop</b>' + row('OS', 'macOS or Windows') + row('.NET', 'SDK 10.0, latest patch') + row('libs', 'installed over months') + row('config', 'local files') }),
    node({ x: 480, y: 0, w: 420, h: 250, cls: 'panel', step: 2, html: '<b>Production server</b>' + row('OS', 'Linux', '2') + row('.NET', 'whatever was installed', '2') + row('libs', 'maybe missing', '2') + row('config', 'environment') }),
    text({ x: 430, y: 100, cls: 'cross', html: '≠', step: 2 }),
    node({ id: 'img', x: 1000, y: 0, w: 440, h: 250, cls: 'violet', tag: 'image', title: 'MyApp.Api image', sub: 'published app + .NET runtime + OS libraries', step: 3, cur: '3' }),
    ...['test', 'staging', 'production'].map((t, i) => node({ id: `e${i}`, x: 1000 + i * 150, y: 370, w: 140, h: 70, cls: 'sm', title: t, step: 4, d: i * 150 })),
    ...[0, 1, 2].map((i) => edge({ from: 'img.b', to: `e${i}.t`, step: 4, d: i * 150, cls: 'accent' })),
    text({ x: 0, y: 330, w: 900, cls: 'big', html: 'Build once. Run the same artifact everywhere.', step: 4 }),
  ]) + support('Package the app with everything it needs, so every environment runs the same thing.'),
};

const FLOW: [string, string, string][] = [
  ['src', 'Source code', 'MyApp.Api'],
  ['df', 'Dockerfile', 'build recipe'],
  ['bd', 'docker build', 'runs the recipe'],
  ['im', 'Image', 'my-api:1.0'],
  ['rg', 'Registry', 'push · pull'],
  ['ct', 'Container', 'docker run'],
];
const FLOW_STEP = [1, 1, 2, 2, 3, 4];
const DEFS: [string, string, number][] = [
  ['Dockerfile', 'Text instructions that describe how to build the image.', 1],
  ['Image', 'Read-only package: published app, runtime and files. Tagged, e.g. my-api:1.0.', 2],
  ['Registry', 'Stores and distributes images: Docker Hub, a cloud registry, a private one.', 3],
  ['Container', 'A running instance of an image. One image can start many containers.', 4],
];

const vocabulary: Slide = {
  id: 'docker-vocabulary',
  title: 'Dockerfile, image, registry, container',
  subtitle: 'Four words, one pipeline from source to a running process.',
  minutes: 1.5,
  steps: [
    'The Dockerfile sits next to the source: the build recipe.',
    'docker build runs the recipe and produces an image.',
    'The image is pushed to a registry.',
    'A server pulls the image and runs it as a container.',
    'Image is to container what a class is to an object.',
  ],
  notes: {
    explain: 'Walk the pipeline left to right and define each word as it appears. The key distinction for the audience is image versus container: the image is the static, versioned artifact; the container is a running process created from it. Many containers can run from the same image.',
    points: [
      'Dockerfile: a text file of instructions (FROM, COPY, RUN, ENTRYPOINT). It lives in the repository. Add a .dockerignore (bin/, obj/, .git) so the build context stays small and local build output does not leak into the image.',
      'Image: layers of files plus metadata (entry point, environment, exposed ports). Immutable once built, identified by tag and digest.',
      'Registry: Docker Hub, GitHub Container Registry, a cloud provider registry. docker push uploads, docker pull downloads.',
      'Container: an isolated process started from an image, with its own filesystem view, network and environment variables.',
      'Configuration such as ConnectionStrings__Default is given to the container at start, not baked into the image.',
      'Alternative without a Dockerfile: dotnet publish -t:PublishContainer builds an image straight from the project.',
    ],
    example: 'Frontend parallel: the production build output in dist/ is like an image; the CDN serving it is like the running container. You do not rebuild per environment, you deploy the same build.',
    clarify: 'Stopping or deleting a container does not delete the image. And changing files inside a running container does not change the image.',
    time: '1.5 min: about 15s per stage, 20s on image versus container.',
    transition: 'Let us open the Dockerfile for MyApp.Api.',
  },
  render: () => {
    const items = FLOW.map(([id, title, sub], i) => node({ id, x: i * 248, y: 0, w: 200, h: 100, cls: id === 'im' ? 'violet' : '', title, sub, step: FLOW_STEP[i], cur: String(FLOW_STEP[i]) }));
    FLOW.slice(1).forEach(([id], i) => items.push(edge({ id: `f${i}`, from: `${FLOW[i][0]}.r`, to: `${id}.l`, step: FLOW_STEP[i + 1]})));
    items.push(packet({ edge: 'f3', step: 3 }), packet({ edge: 'f4', step: 4 }));
    const cols = 'grid-template-columns:220px 1fr;gap:0 24px';
    items.push(raw({ html: `<div class="cmp" style="top:150px">${DEFS.map(([k, v, st]) => `<div class="row" data-step="${st}" data-cur="${st}" style="${cols}"><span class="k">${k}</span><span class="r">${v}</span></div>`).join('')}</div>` }));
    items.push(text({ x: 0, y: 440, w: 1440, html: '<b>Image : container = class : object.</b> One definition, many running instances.', step: 5 }));
    return canvas(items) + support('Build an image once, store it in a registry, run it as containers.');
  },
};

const DOCKERFILE = `[[mark b cur=1]]FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src[[/mark]]
[[mark r cur=2]]COPY *.csproj ./
RUN dotnet restore[[/mark]]
[[mark p cur=3]]COPY . .
RUN dotnet publish -c Release -o /app/publish[[/mark]]
[[mark f cur=4]]FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app[[/mark]]
[[mark c cur=5]]COPY --from=build /app/publish .[[/mark]]
[[mark u cur=6]]USER $APP_UID[[/mark]]
[[mark e cur=6]]EXPOSE 8080[[/mark]]
[[mark n cur=6]]ENTRYPOINT ["dotnet", "MyApp.Api.dll"][[/mark]]`;

const dockerfile: Slide = {
  id: 'multi-stage-dockerfile',
  title: 'A multi-stage Dockerfile',
  subtitle: 'Build with the SDK, ship only the runtime.',
  minutes: 1.5,
  steps: [
    'Stage 1 starts from the .NET 10 SDK image.',
    'Copy the project file and restore first: this layer is cached until dependencies change.',
    'Copy the rest and publish a Release build.',
    'Stage 2 starts again from the smaller ASP.NET Core runtime image.',
    'Only the publish output is copied across. The SDK stays behind.',
    'Run as the non-root app user, document port 8080, start MyApp.Api.dll.',
    'The final image contains the runtime and the app, not the compilers.',
  ],
  notes: {
    explain: 'A multi-stage build uses one image to build and another to run. The SDK image has the compiler, NuGet and build tools: needed to publish, useless at runtime. The aspnet image has only the .NET runtime and ASP.NET Core. COPY --from=build moves just the published files into the final stage, so the shipped image is smaller and has less attack surface.',
    points: [
      'sdk:10.0 and aspnet:10.0 must match the project\'s target framework (net10.0). Mixing versions breaks the build or the start.',
      'Copying the .csproj and restoring before copying the source lets Docker reuse the restore layer when only code changes.',
      'dotnet publish -c Release -o /app/publish produces MyApp.Api.dll and its dependencies.',
      'The .NET 10 images are based on Ubuntu by default. Since .NET 8 they include a non-root user; USER $APP_UID switches to it.',
      'Since .NET 8 the official ASP.NET Core images make Kestrel listen on port 8080 by default. Change it with ASPNETCORE_HTTP_PORTS if needed.',
      'EXPOSE 8080 is documentation: it records which port the app uses. It does not publish the port and does not configure Kestrel.',
      'Build-time dependencies (SDK, NuGet cache) stay in stage 1; runtime dependencies (runtime, app files) are in stage 2.',
    ],
    example: 'Typical result: the SDK image is several times larger than the aspnet runtime image, so the shipped image shrinks a lot and pulls faster on every deploy.',
    clarify: 'EXPOSE does not open anything. If Kestrel listened on 5000 instead, EXPOSE 8080 would not fix it; the app config and the -p mapping must agree with what Kestrel really listens on.',
    time: '1.5 min: 40s stage 1, 30s stage 2, 20s the last three lines.',
    transition: 'Now build the image and run it.',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 740, h: 506, file: 'Dockerfile', lang: 'dockerfile', src: DOCKERFILE, step: 1 }),
    node({ x: 800, y: 0, w: 640, h: 200, cls: 'region', sub: 'stage: build', step: 1 }),
    node({ x: 830, y: 50, w: 280, h: 120, tag: 'base', title: 'sdk:10.0', sub: 'compiler · NuGet', step: 1, cur: '1-2' }),
    node({ id: 'out', x: 1140, y: 50, w: 270, h: 120, cls: 'mono', title: '/app/publish', sub: 'MyApp.Api.dll + deps', step: 3, cur: '3' }),
    node({ x: 800, y: 290, w: 640, h: 200, cls: 'region', sub: 'stage: final', step: 4 }),
    node({ x: 830, y: 340, w: 280, h: 120, tag: 'base', title: 'aspnet:10.0', sub: 'runtime only', step: 4, cur: '4' }),
    node({ id: 'app', x: 1140, y: 340, w: 270, h: 120, cls: 'violet', title: 'MyApp.Api', sub: 'user app · :8080', step: 5, cur: '6-7' }),
    edge({ id: 'cp', from: 'out.b', to: 'app.t', step: 5, cls: 'accent', label: 'COPY --from=build', lx: -110, ly: 0 }), packet({ edge: 'cp', step: 5 }),
    text({ x: 800, y: 500, w: 640, cls: 'lane', html: 'shipped: stage final only', step: 7 }),
  ]) + support('Build-time tools stay in the build stage. The final image carries only what runs.'),
};

const RUN = `[[mark b cur=1]]$ docker build -t my-api:1.0 .[[/mark]]
[[mark r cur=2-3]]$ docker run -p 8080:8080 my-api:1.0[[/mark]]
[[mark c cur=4]]$ curl http://localhost:8080/health
Healthy[[/mark]]`;

const runPorts: Slide = {
  id: 'run-and-ports',
  title: 'Build, run and publish a port',
  subtitle: 'The container listens inside. -p connects it to the host.',
  minutes: 1,
  steps: [
    'docker build turns the Dockerfile into the image my-api:1.0.',
    'docker run starts a container; Kestrel listens on 8080 inside it.',
    '-p HOST:CONTAINER publishes the container port on the host.',
    'A request to localhost:8080 on the host reaches Kestrel in the container.',
    'EXPOSE documents. -p publishes. Kestrel decides where it actually listens.',
  ],
  notes: {
    explain: 'A container has its own network namespace. Kestrel listening on 8080 inside the container is not reachable from the host until the port is published with -p. The left number is the host port, the right number is the container port. They do not have to match: -p 5000:8080 would expose the same app on localhost:5000.',
    points: [
      'docker build -t my-api:1.0 . builds from the Dockerfile in the current directory and tags the result.',
      'docker run -p 8080:8080 my-api:1.0 starts a container and maps host port 8080 to container port 8080.',
      'The container port must be the port Kestrel listens on: 8080 by default in the .NET 8+ images.',
      'Configuration is passed at run time: docker run -e ConnectionStrings__Default=... my-api:1.0.',
      'In a deployed platform, the platform does the port mapping and routes traffic; you rarely type -p in production.',
      'Demo (60 s): build MyApp.Api, run it, curl /health and /api/products/42 on the host.',
    ],
    example: 'Two copies on one laptop: docker run -p 8081:8080 my-api:1.0 and docker run -p 8082:8080 my-api:1.0. Same container port, different host ports.',
    clarify: 'If curl fails, check three things in order: Kestrel\'s listening port (logs say "Now listening on"), the -p mapping, and whether the app listens on all interfaces inside the container (the images do this by default).',
    time: '1 min: 15s build, 25s run and mapping, 20s the request.',
    transition: 'The image runs on a laptop. How does it run for real users?',
  },
  render: () => canvas([
    code({ x: 0, y: 0, w: 640, h: 226, file: 'terminal', lang: 'term', src: RUN, step: 1 }),
    node({ x: 700, y: 0, w: 740, h: 300, cls: 'region', sub: 'host machine', step: 2 }),
    node({ id: 'hp', x: 718, y: 130, w: 260, h: 90, cls: 'mono', title: 'localhost:8080', sub: 'host port', step: 3, cur: '3' }),
    node({ x: 1010, y: 50, w: 400, h: 220, cls: 'region', sub: 'container my-api:1.0', step: 2 }),
    node({ id: 'ks', x: 1040, y: 130, w: 340, h: 90, cls: 'violet', title: 'Kestrel :8080', sub: 'container port', step: 2, cur: '2' }),
    edge({ id: 'map', from: 'hp.r', to: 'ks.l', step: 3, cls: 'accent' }), packet({ edge: 'map', step: 4 }),
    text({ x: 0, y: 270, cls: 'big', html: '-p <span class="accent">8080</span>:<span style="color:var(--violet)">8080</span>', step: 3 }),
    text({ x: 0, y: 326, cls: 'lane', html: 'host port : container port', step: 3 }),
    node({ x: 700, y: 340, w: 740, h: 120, cls: 'notice', step: 5, html: '<b>EXPOSE documents. -p publishes.</b><span class="sub">Kestrel\'s own configuration decides the container port.</span>' }),
  ]) + support('Image built once; container started with a port mapping; request answered.'),
};

export const section: Section = {
  id: 'packaging-with-docker', title: 'Packaging with Docker', minutes: 5, slides: [whyPackage, vocabulary, dockerfile, runPorts],
};
