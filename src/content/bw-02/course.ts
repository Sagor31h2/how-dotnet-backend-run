import type { Course } from '../../types.ts';
import { chapter as chapter01 } from './chapter-01/chapter.ts';
import { chapter as chapter02 } from './chapter-02/chapter.ts';
import { chapter as chapter03 } from './chapter-03/chapter.ts';
import { chapter as chapter04 } from './chapter-04/chapter.ts';
import { chapter as chapter05 } from './chapter-05/chapter.ts';

export const course: Course = {
  id: 'BW-02',
  title: 'How Backends Run: The .NET Runtime, Web Servers & Async',
  chapters: [chapter01, chapter02, chapter03, chapter04, chapter05],
};
