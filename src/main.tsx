import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { registerServiceWorker } from './features/notifications/push';
import './tokens.css';
import './styles.css';

registerServiceWorker();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
