import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Leads } from './pages/Leads';
import { Clients } from './pages/Clients';
import { Tasks } from './pages/Tasks';
import { CalendarPage } from './pages/CalendarPage';
import { DocumentTemplates } from './pages/DocumentTemplates';
import { SearchResults } from './pages/SearchResults';
import { SettingsPage } from './pages/SettingsPage';
import { Counterparties } from './pages/Counterparties';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: 'leads', Component: Leads },
      { path: 'tasks', Component: Tasks },
      { path: 'clients', Component: Clients },
      { path: 'counterparties', Component: Counterparties },
      { path: 'calendar', Component: CalendarPage },
      { path: 'templates', Component: DocumentTemplates },
      { path: 'search', Component: SearchResults },
      { path: 'settings', Component: SettingsPage },
    ],
  },
]);
