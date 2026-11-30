import { RouterProvider } from 'react-router';
import { AuthProvider } from '@/app/auth/AuthContext';
import { router } from '@/navigation/router';

/**
 * Application root. Providers are added as their milestones arrive: TanStack Query (M4).
 */
export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
