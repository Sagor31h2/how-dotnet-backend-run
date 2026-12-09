// Chapter shell; sections are assembled in order from the section modules.
import type { Chapter } from '../../../types.ts';
import { section as manyRequestsProblem } from './sections/many-requests-problem.ts';
import { section as threadsAndConcurrency } from './sections/threads-and-concurrency.ts';
import { section as dotnetThreadpool } from './sections/dotnet-threadpool.ts';
import { section as asyncAwait } from './sections/async-await.ts';
import { section as ioCpuAndMistakes } from './sections/io-cpu-and-mistakes.ts';

export const chapter: Chapter = {
  id: 'chapter-03', number: 3, title: 'Doing Many Things at Once', minutes: 30,
  // [outcome, section number that teaches it]
  outcomes: [
    ['Backends must handle many requests concurrently.', 1],
    ['Concurrency is not parallelism.', 2],
    ['What processes and threads are.', 2],
    ['How the .NET ThreadPool runs work.', 3],
    ['What asynchronous programming actually means.', 4],
    ['How async and await work in C#.', 4],
    ['Why async I/O improves server scalability.', 4],
    ['How ASP.NET Core serves many simultaneous requests.', 4],
    ['I/O-bound versus CPU-bound work.', 5],
    ['Why .Result and blocking calls hurt performance.', 5],
  ],
  sections: [manyRequestsProblem, threadsAndConcurrency, dotnetThreadpool, asyncAwait, ioCpuAndMistakes],
};
