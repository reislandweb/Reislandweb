import ExperienceScene from './components/ExperienceScene.jsx';
import HUD from './components/HUD.jsx';
import ServiceDemo from './components/ServiceDemo.jsx';
import ContactModal from './components/ContactModal.jsx';
import Preloader from './components/Preloader.jsx';

// Capas (de fondo a frente): escena 3D → HUD → panel de servicio → contacto → precarga
export default function App() {
  return (
    <>
      <ExperienceScene />
      <HUD />
      <ServiceDemo />
      <ContactModal />
      <Preloader />
    </>
  );
}
