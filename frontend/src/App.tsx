import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from './app/queryClient';
import { router } from './app/router';
import { AuthProvider } from './shared/auth';
import { CampusPresenceProvider } from './features/landing/CampusPresence';
import { NotificationProvider } from './shared/notifications';
import { ThemeProvider } from './shared/theme';

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <NotificationProvider>
          <AuthProvider>
            <CampusPresenceProvider>
              <RouterProvider router={router} />
            </CampusPresenceProvider>
          </AuthProvider>
        </NotificationProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
