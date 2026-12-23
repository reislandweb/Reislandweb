import { createRoot } from 'react-dom/client';
import { ExperienceProvider } from './context/ExperienceContext.jsx';
import App from './App.jsx';

import './styles/variables.css';
import './styles/base.css';
import './styles/preloader.css';
import './styles/hud.css';
import './styles/panel.css';
import './styles/demos.css';
import './styles/contact.css';

// Nota: no usamos <StrictMode> a propósito: en desarrollo montaría la escena 3D dos veces.
createRoot(document.getElementById('root')).render(
  <ExperienceProvider>
    <App />
  </ExperienceProvider>
);
