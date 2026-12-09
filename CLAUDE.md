# BW-02 "How Backends Run": teaching deck

Animated, projector-first slide deck for an instructor-led course. Chapter 1 ("The .NET Platform", 16 slides, 5 sections, 30 min), Chapter 2 ("Web Servers", 14 slides, 5 sections, 20 min), Chapter 3 ("Doing Many Things at Once", 17 slides, 5 sections, 30 min), Chapter 4 ("Inside an ASP.NET Core App", 16 slides, 5 sections, 30 min) and Chapter 5 ("From Laptop to Production", 13 slides, 5 sections, 20 min) are done. The course is complete.

## Commands
- `npm run dev`: Vite dev server
- `npm test`: compiles tests with `tsconfig.test.json` into `.test-out/`, then runs `node --test`. The local Node 24 has no TypeScript support, so `.ts` files can't run directly.
- `npm run build`: `tsc --noEmit`, then `vite build` into `dist/`
- Run `npm test` and `npm run build` before calling work done.

## Layout
- `src/engine.ts`: `mount(course)` handles rendering, steps, sidebar, notes, overview, fullscreen, keys and URL hash `#/<chapter-id>/<slide>/<step>` (legacy `#/<slide>/<step>` opens chapter 1). `mount(course)` loads one chapter at a time and switches from the sidebar header or the overview.
- `src/nav.ts`: pure navigation reducer, the main test seam.
- `src/highlight.ts`: code highlighter for csharp, xml, js, py, il, http, conf (nginx-style), dockerfile, json and term (alias `sh`), with `[[mark id cur=..]]…[[/mark]]` markers. Unknown languages render as plain text.
- `src/diagram.ts`: shared SVG/HTML helpers (`node`, `edge`, `text`, `code`, `button`, `packet`, `canvas`, `support`, `tree`). Reuse these; don't hand-write markup.
- `src/types.ts`: `Course`, `Chapter`, `Section`, `Slide`, `Notes`. A `Course` has `chapters`; a `Chapter` owns its `sections`.
- `src/content/bw-02/course.ts` exports `course` and lists the registered chapters. Only registered chapters appear in the switcher.
- `src/content/bw-02/chapter-NN/chapter.ts` exports `chapter` and imports its section modules explicitly, in teaching order.
- Each file in `sections/*.ts` exports `section` with its slides.
- `docs/specs/bw02-ch1-dotnet-deck.md`: the original chapter 1 spec. It describes the earlier plain-JS layout (`js/*.js`, globals) in `../site 2`, but its content and design rules still apply.

## Slides
- Fixed 1600×900 stage, scaled to fit. It must stay readable at 1920×1080 and 1366×768.
- A slide's state is a pure function of (slide, step), so every step must reverse exactly.
- Step attributes in `render()` markup:
  - `data-step="n"`: visible from step n
  - `data-until="n"`: visible until step n
  - `data-cur`: highlighted on given steps, e.g. `"3"`, `"3-5"` or `"2,6-7"`
  - `data-dim`
  - `data-show`, `data-lit`, `data-set`: widget views
  - `data-packet`: a dot animated along an edge
- Every slide has full `notes` (explain, points, example, clarify, time, transition). Notes stay hidden by default; press N to toggle.
- Section minutes must add up to the chapter's minutes. Tests check this and the step references.

## Content rules
- Technically accurate and current: .NET 10 is the LTS (Nov 2025); .NET 11 is STS (GA Nov 10 2026, C# 15). .NET 8 and 9 support ended Nov 10 2026.
- No exercises or quizzes.
- One concept per slide, diagram first, minimal chrome. Respect reduced motion.
- Only dev dependencies are `vite` and `typescript`. Ask before adding any other.
