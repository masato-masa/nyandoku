import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './ui/styles.css';
import { startAds } from './native/ads';
import { installUiSounds } from './core/sfx';

installUiSounds();

// アプリ版だけ: UI が出てから少し待って、同意・ATT・広告の準備を始める（ブラウザ版は何もしない）。
window.setTimeout(() => void startAds(), 1500);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
