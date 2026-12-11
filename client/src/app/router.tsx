import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./shell/AppShell";
import { RouteError } from "./shell/RouteError";
import { paths } from "./routing/routes";
import { HomePage } from "../features/home/HomePage";
import { WorkArchivePage } from "../features/work/WorkArchivePage";
import { ProjectPage } from "../features/work/ProjectPage";
import { NotFoundPage } from "../features/not-found/NotFoundPage";

// Browser-history router (React Router 7 data router, needed for <ScrollRestoration />).
// All routes are children of the persistent AppShell layout route.
//
// Routes are bundled eagerly: together they add only a few kilobytes, so splitting them would
// add a network round trip to every first visit of /work or /work/:slug for no measurable gain.
// See PERFORMANCE-AND-BUNDLE-REPORT.md.

// Development-only design-system specimen. import.meta.env.DEV is statically false in production
// builds, so this route and its module are removed from the production bundle.
const developmentRoutes = import.meta.env.DEV
  ? [{
      path: "__design-system",
      lazy: async () => ({ Component: (await import("../features/specimen/DesignSystemSpecimen")).DesignSystemSpecimen }),
    }]
  : [];

export const router = createBrowserRouter([
  {
    path: paths.home,
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "work", element: <WorkArchivePage /> },
      { path: "work/:slug", element: <ProjectPage /> },
      ...developmentRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
