import { RouterProvider } from 'react-router';
import { router } from '@/navigation/router';

/**
 * Application root. Providers are added as their milestones arrive:
 * TanStack Query (M2), auth provider (M3).
 */
export function App() {
  return <RouterProvider router={router} />;
}
