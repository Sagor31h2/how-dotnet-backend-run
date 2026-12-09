// Chapter shell; sections are assembled in order from the section modules.
import type { Chapter } from '../../../types.ts';
import { section as whatIsAWebServer } from './sections/what-is-a-web-server.ts';
import { section as meetKestrel } from './sections/meet-kestrel.ts';
import { section as reverseProxy } from './sections/reverse-proxy.ts';
import { section as iisNginxCloud } from './sections/iis-nginx-cloud.ts';
import { section as otherPlatformsWeb } from './sections/other-platforms-web.ts';

export const chapter: Chapter = {
  id: 'chapter-02', number: 2, title: 'Web Servers', minutes: 20,
  // [outcome, section number that teaches it]
  outcomes: [
    ['A web server accepts connections and answers HTTP requests.', 1],
    ['Kestrel is ASP.NET Core\'s built-in, cross-platform web server.', 2],
    ['A request travels from the browser through Kestrel and middleware to an endpoint.', 2],
    ['Reverse proxies and load balancers add a public-facing traffic layer.', 3],
    ['IIS, Nginx and cloud load balancers overlap but differ in primary role.', 4],
    ['Node.js and Python split server and framework differently.', 5],
  ],
  sections: [whatIsAWebServer, meetKestrel, reverseProxy, iisNginxCloud, otherPlatformsWeb],
};
