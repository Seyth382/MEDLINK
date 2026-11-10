import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { installReviewNavigationGuard } from '@/features/processing/navigation';
import { App } from '@/app/App';
import '@/app/styles.css';

const container = document.getElementById('root');

if (!container) {
  throw new Error('No se encontró el contenedor de MEDLINK.');
}

installReviewNavigationGuard();

createRoot(container).render(
  <StrictMode>
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
