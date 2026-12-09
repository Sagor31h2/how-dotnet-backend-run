export interface Notes {
  explain: string;
  points: string[];
  example: string;
  clarify: string;
  time: string;
  transition: string;
}

export type SetView = (el: DeckElement, key: string, value: string) => void;

// The mounted slide element carries its widget state and cached queries.
export interface DeckElement extends HTMLElement {
  _views: Record<string, string>;
  _q: {
    step: HTMLElement[];
    until: HTMLElement[];
    dim: HTMLElement[];
    cur: HTMLElement[];
    dots: (SVGElement & { _raf?: number })[];
  };
}

export interface Slide {
  id: string;
  title: string;
  subtitle: string;
  minutes: number;
  steps: string[];
  notes: Notes;
  render: () => string;
  onStep?: (el: DeckElement, step: number, setView: SetView) => void;
}

export interface Section {
  id: string;
  title: string;
  minutes: number;
  slides: Slide[];
}

export interface Chapter {
  id: string;
  number: number;
  title: string;
  minutes: number;
  // [outcome, section number that teaches it]
  outcomes: [string, number][];
  sections: Section[];
}

export interface Course {
  id: string;
  title: string;
  chapters: Chapter[];
}

export interface NavState {
  slide: number;
  step: number;
}
