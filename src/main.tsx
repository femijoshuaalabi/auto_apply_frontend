import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/app.css';
import { App } from './App';

const container = document.getElementById('mevron-root');
if (!container) throw new Error('Root element #mevron-root is missing');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
