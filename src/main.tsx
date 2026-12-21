import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initAnalytics } from './utils/analytics';
import { ThemeProvider } from './context/ThemeContext';

declare global {
  interface Window {
    __SBKHUSH_BOOTED__?: boolean;
    __BAZAARPK_BOOTED__?: boolean;
  }
}

initAnalytics();

const rootEl = document.getElementById('root');

if (rootEl) {
  try {
    createRoot(rootEl).render(
      <ThemeProvider>
        <App />
      </ThemeProvider>
    );
    window.__SBKHUSH_BOOTED__ = true;
    window.__BAZAARPK_BOOTED__ = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    rootEl.textContent = '';
    const box = document.createElement('div');
    box.style.cssText =
      'font-family:sans-serif;padding:24px;max-width:520px;margin:48px auto;border:1px solid #fecdd3;background:#fff1f2;border-radius:12px;color:#881337;';
    const heading = document.createElement('h2');
    heading.style.cssText = 'margin:0 0 8px;font-size:18px;';
    heading.textContent = 'Failed to start application';
    const body = document.createElement('p');
    body.style.cssText = 'margin:0;font-size:13px;line-height:1.5;';
    body.textContent = message;
    box.appendChild(heading);
    box.appendChild(body);
    rootEl.appendChild(box);
  }
}
