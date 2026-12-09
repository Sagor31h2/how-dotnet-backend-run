// Chapter shell; sections are assembled in order from the section modules.
import type { Chapter } from '../../../types.ts';
import { section as appAnatomy } from './sections/app-anatomy.ts';
import { section as startupAndDi } from './sections/startup-and-di.ts';
import { section as middlewarePipeline } from './sections/middleware-pipeline.ts';
import { section as routingAndEndpoints } from './sections/routing-and-endpoints.ts';
import { section as requestEndToEnd } from './sections/request-end-to-end.ts';

export const chapter: Chapter = {
  id: 'chapter-04', number: 4, title: 'Inside an ASP.NET Core App', minutes: 30,
  // [outcome, section number that teaches it]
  outcomes: [
    ['The structure of an ASP.NET Core project.', 1],
    ['What Program.cs does at startup.', 2],
    ['How dependency injection and service lifetimes work.', 2],
    ['What middleware is and how it wraps the request.', 3],
    ['Why middleware order matters.', 3],
    ['The difference between authentication and authorization.', 3],
    ['How routing selects an endpoint.', 4],
    ['Controllers versus Minimal APIs.', 4],
    ['How model binding and validation work.', 4],
    ['How one request flows through the whole application.', 5],
  ],
  sections: [appAnatomy, startupAndDi, middlewarePipeline, routingAndEndpoints, requestEndToEnd],
};
