// Chapter shell; sections are assembled in order from the section modules.
import type { Chapter } from '../../../types.ts';
import { section as understandingDotnet } from './sections/understanding-dotnet.ts';
import { section as dotnetVsFramework } from './sections/dotnet-vs-framework.ts';
import { section as executionPipeline } from './sections/execution-pipeline.ts';
import { section as nugetAndCli } from './sections/nuget-and-cli.ts';
import { section as otherPlatforms } from './sections/other-platforms.ts';

export const chapter: Chapter = {
  id: 'chapter-01', number: 1, title: 'The .NET Platform', minutes: 30,
  // [outcome, section number that teaches it]
  outcomes: [
    ['.NET is a platform; modern .NET is not .NET Framework.', 2],
    ['Each project file names the .NET it targets.', 2],
    ['C# compiles to IL; the JIT turns IL into native code.', 3],
    ['The CLR loads assemblies and manages memory.', 3],
    ['NuGet restores the packages a project declares.', 4],
    ['dotnet new, build, run and publish.', 4],
    ['Node.js and Python execute code differently.', 5],
    ['Platforms differ in when code is translated, not whether.', 5],
  ],
  sections: [understandingDotnet, dotnetVsFramework, executionPipeline, nugetAndCli, otherPlatforms],
};
