import { lazy } from 'react';
import type { RouteObject } from 'react-router-dom';

export const devOnlyRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'ui-test',
        Component: lazy(() =>
          import('../pages/UiTestPage').then((m) => ({ default: m.UiTestPage })),
        ),
      },
      {
        path: 'modules/:modulePath',
        Component: lazy(() =>
          import('../features/modules/ModulePingPage').then((m) => ({
            default: m.ModulePingPage,
          })),
        ),
      },
    ]
  : [];
