// Chapter shell; sections are assembled in order from the section modules.
import type { Chapter } from '../../../types.ts';
import { section as devVsProd } from './sections/dev-vs-prod.ts';
import { section as configAndSecrets } from './sections/config-and-secrets.ts';
import { section as packagingWithDocker } from './sections/packaging-with-docker.ts';
import { section as deployAndOperate } from './sections/deploy-and-operate.ts';
import { section as journeyToProduction } from './sections/journey-to-production.ts';

export const chapter: Chapter = {
  id: 'chapter-05', number: 5, title: 'From Laptop to Production', minutes: 20,
  // [outcome, section number that teaches it]
  outcomes: [
    ['Development versus production environments.', 1],
    ['How configuration works across environments.', 2],
    ['Why secrets stay out of source code.', 2],
    ['How Docker packages a .NET application.', 3],
    ['How a containerized backend is deployed.', 4],
    ['How health checks signal availability.', 4],
    ['How logs, metrics and traces diagnose problems.', 4],
    ['How the complete deployment architecture fits together.', 5],
  ],
  sections: [devVsProd, configAndSecrets, packagingWithDocker, deployAndOperate, journeyToProduction],
};
