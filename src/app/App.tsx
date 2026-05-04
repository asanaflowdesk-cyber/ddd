import { RouterProvider } from 'react-router';
import { router } from './routes';
import { LanguageProvider } from './contexts/LanguageContext';
import { UnifiedCrmProvider } from './unified/UnifiedCrmContext';

export default function App() {
  return (
    <LanguageProvider>
      <UnifiedCrmProvider>
        <RouterProvider router={router} />
      </UnifiedCrmProvider>
    </LanguageProvider>
  );
}
