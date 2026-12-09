// Pure navigation reducer. State is {slide, step}; step 0 = only the title is shown.
import type { NavState } from './types.ts';

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

export const Nav = {
  first: (): NavState => ({ slide: 0, step: 0 }),

  last(steps: number[]): NavState {
    const slide = steps.length - 1;
    return { slide, step: steps[slide] };
  },

  go(steps: number[], slide: number, step = 0): NavState {
    const s = clamp(slide, 0, steps.length - 1);
    return { slide: s, step: clamp(step, 0, steps[s]) };
  },

  next(state: NavState, steps: number[]): NavState {
    if (state.step < steps[state.slide]) return { slide: state.slide, step: state.step + 1 };
    return state.slide < steps.length - 1 ? { slide: state.slide + 1, step: 0 } : state;
  },

  prev(state: NavState, steps: number[]): NavState {
    if (state.step > 0) return { slide: state.slide, step: state.step - 1 };
    return state.slide > 0 ? { slide: state.slide - 1, step: steps[state.slide - 1] } : state;
  },

  // Chapter ids start with a letter, so an all-digit first segment is a legacy `#/<slide>/<step>` link (chapter 0).
  parseHash(hash: string, chapters: { id: string; steps: number[] }[]): { chapter: number } & NavState {
    const none = { chapter: 0, ...Nav.first() };
    const m = /^#\/([\w-]+)(?:\/(\d+))?(?:\/(\d+))?$/.exec(hash || '');
    if (!m) return none;
    const legacy = /^\d+$/.test(m[1]);
    const ci = legacy ? 0 : chapters.findIndex((c) => c.id === m[1]);
    if (ci < 0 || (legacy && m[3])) return none;
    const [slide, step] = legacy ? [m[1], m[2]] : [m[2], m[3]];
    return { chapter: ci, ...(slide ? Nav.go(chapters[ci].steps, Number(slide) - 1, Number(step || 0)) : Nav.first()) };
  },

  toHash: (id: string, state: NavState) => `#/${id}/${state.slide + 1}/${state.step}`,
};
