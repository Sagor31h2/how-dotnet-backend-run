# BW-02: How Backends Run

This repo contains the slide project for the 2nd class of the Backend course, taken for the AIT internal engineering team. It also holds the demo project the slides refer to.

**Live site:** https://sagor31h2.github.io/how-dotnet-backend-run/

## Contents

### Slides

An animated slide deck in five chapters (Vite + TypeScript).

| # | Chapter | Slides | Time |
|---|---------|--------|------|
| 1 | The .NET Platform | 16 | 30 min |
| 2 | Web Servers | 14 | 20 min |
| 3 | Doing Many Things at Once | 17 | 30 min |
| 4 | Inside an ASP.NET Core App | 16 | 30 min |
| 5 | From Laptop to Production | 13 | 20 min |

Slide sources are in `src/content/bw-02/`. Press `N` in the deck to show the speaker notes.

### Demo project

`demo/MyApp` is the example .NET solution used in the class:

- `MyApp.Api`: ASP.NET Core web API (controllers, services, EF Core data context, Dockerfile)
- `MyApp.Worker`: background worker service

## Run the slides locally

```bash
npm install
npm run dev
```

Other commands: `npm test`, `npm run build` (output in `dist/`).

## Run the demo

```bash
cd demo/MyApp
dotnet run --project MyApp.Api
```

## Deployment

Every push to `main` builds the deck and publishes it to GitHub Pages (`.github/workflows/pages.yml`).
