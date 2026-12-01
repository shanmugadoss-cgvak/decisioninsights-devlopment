import { RouterProvider } from 'react-router';
import { router } from '@/navigation/router';
import { AppProviders } from './AppProviders';

/** Application root: the server-state cache, the session, then the routes. */
export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
