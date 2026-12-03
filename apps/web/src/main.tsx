import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/index.css';

// Subtle DevTools console signature for developers & recruiters
if (typeof window !== 'undefined' && typeof console !== 'undefined') {
  console.log(
    '%c ♠ BLUFF MASTER %c Engineered by Jatin (@SwamiCodes) ',
    'background:#0B2117;color:#F0D69E;font-weight:800;padding:4px 8px;border:1px solid #D6B77B;border-radius:4px 0 0 4px;',
    'background:#164B35;color:#FFF8E7;font-weight:600;padding:4px 8px;border:1px solid #D6B77B;border-left:none;border-radius:0 4px 4px 0;',
  );
  console.log(
    '%cPortfolio:%c https://jatindev-portfolio.vercel.app/  |  %cGitHub:%c https://github.com/SwamiCodes',
    'color:#D6B77B;font-weight:700;',
    'color:#A9BCB0;',
    'color:#D6B77B;font-weight:700;',
    'color:#A9BCB0;',
  );
}

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found.');
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
