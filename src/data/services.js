// ─────────────────────────────────────────────────────────────
// Catálogo de servicios de REISLANDWEB.
// Para añadir/quitar un servicio: edita este array, crea su demo en
// src/demos/ y regístrala en src/components/ServiceDemo.jsx.
//
// `angle` = posición de la isla alrededor del núcleo (grados, plano XZ).
// El camino de entrada (la calle) llega desde los 90°, por eso no se usa.
// ─────────────────────────────────────────────────────────────

export const SERVICES = [
  {
    id: 'frontend',
    index: 1,
    name: 'FRONTEND & 3D WEB',
    short: 'Webs inmersivas',
    angle: 240,
    color: '#00f0ff',
    tagline: 'Interfaces rápidas, modernas y con experiencias 3D que se recuerdan.',
    description:
      'Diseñamos y desarrollamos la parte visible de tu negocio: webs a medida, landing pages y experiencias interactivas con animación y 3D en tiempo real, sin plantillas genéricas.',
    offers: [
      'Webs corporativas y landings en React, rápidas y responsive',
      'Escenas 3D interactivas con Three.js y animación con GSAP',
      'Diseño de interfaz coherente con tu marca',
      'Accesibilidad y SEO técnico desde el primer día',
    ],
    benefits: [
      'Te diferencias de la competencia con una primera impresión memorable',
      'Más tiempo de permanencia y más conversión',
      'Una base de código limpia que puede seguir creciendo',
    ],
    tech: ['React', 'Three.js', 'GSAP', 'Vite'],
  },
  {
    id: 'saas',
    index: 2,
    name: 'APP WEB & SAAS',
    short: 'Paneles y plataformas',
    angle: 180,
    color: '#8b5cf6',
    tagline: 'Aplicaciones web a medida para gestionar tu negocio o lanzar tu producto.',
    description:
      'Construimos paneles de gestión, portales de cliente y productos SaaS completos: autenticación, roles, dashboards y flujos de trabajo adaptados a cómo trabaja tu equipo.',
    offers: [
      'Dashboards con métricas en tiempo real',
      'Portales de cliente, ERPs ligeros y herramientas internas',
      'Login, roles y permisos',
      'Planes y suscripciones para tu SaaS',
    ],
    benefits: [
      'Automatizas tareas manuales y reduces errores',
      'Decisiones basadas en datos, no en intuición',
      'Un producto escalable que crece con tus usuarios',
    ],
    tech: ['React', 'Node.js', 'SQL / NoSQL', 'REST'],
  },
  {
    id: 'api',
    index: 3,
    name: 'API & BACKEND LÓGICA',
    short: 'El motor invisible',
    angle: 120,
    color: '#00f0ff',
    tagline: 'La lógica de negocio, los datos y las integraciones que lo hacen funcionar todo.',
    description:
      'Diseñamos APIs claras y seguras y la lógica de servidor que las sostiene: bases de datos, autenticación, pagos e integraciones con los servicios que ya usas.',
    offers: [
      'APIs REST documentadas y versionadas',
      'Modelado y optimización de bases de datos',
      'Integraciones con pasarelas de pago, CRMs y terceros',
      'Autenticación, validación y seguridad',
    ],
    benefits: [
      'Tus sistemas hablan entre sí sin trabajo manual',
      'Un backend estable que aguanta picos de tráfico',
      'Datos ordenados y listos para analizar',
    ],
    tech: ['Node.js', 'Express', 'PostgreSQL', 'MongoDB'],
  },
  {
    id: 'cloud',
    index: 4,
    name: 'OPTIMIZACIÓN Y NUBE',
    short: 'Rendimiento y despliegue',
    angle: 60,
    color: '#8b5cf6',
    tagline: 'Tu web más rápida, más segura y siempre disponible.',
    description:
      'Auditamos el rendimiento de tu web, la optimizamos y la desplegamos en la nube con CDN, caché, copias de seguridad y monitorización.',
    offers: [
      'Auditoría de rendimiento y Core Web Vitals',
      'Despliegue en la nube y migraciones',
      'CDN, caché y compresión de recursos',
      'Seguridad básica, HTTPS y copias de seguridad',
    ],
    benefits: [
      'Páginas que cargan en menos de 2 segundos',
      'Mejor posicionamiento en buscadores',
      'Menos caídas y menos sustos',
    ],
    tech: ['CDN', 'Docker', 'CI/CD', 'Lighthouse'],
  },
  {
    id: 'ecommerce',
    index: 5,
    name: 'E-COMMERCE TIENDAS',
    short: 'Vende online',
    angle: 0,
    color: '#00f0ff',
    tagline: 'Tiendas online rápidas, fáciles de gestionar y listas para vender.',
    description:
      'Creamos tiendas online a medida o sobre plataformas consolidadas: catálogo, carrito, pagos seguros, envíos y panel de gestión pensado para que lo uses tú.',
    offers: [
      'Catálogo, variantes de producto y stock',
      'Carrito y checkout optimizados',
      'Pasarelas de pago (Stripe, PayPal, Redsys…)',
      'Panel de pedidos y analítica de ventas',
    ],
    benefits: [
      'Vendes 24/7 sin depender de intermediarios',
      'Menos abandono de carrito gracias a un checkout simple',
      'Control total de tu marca y tus clientes',
    ],
    tech: ['React', 'Stripe', 'Node.js', 'SEO'],
  },
  {
    id: 'ai',
    index: 6,
    name: 'INTELIGENCIA ARTIFICIAL',
    short: 'Asistentes y automatización',
    angle: 300,
    color: '#8b5cf6',
    tagline: 'Asistentes de IA integrados en tu web y automatizaciones conectadas a tus herramientas.',
    description:
      'Integramos asistentes y agentes de IA dentro de tu web y conectamos automatizaciones con tu CRM, tu email o tus hojas de cálculo para ahorrar tiempo y atender mejor a tus clientes.',
    offers: [
      'Chatbots y asistentes de IA integrados en tu web',
      'Automatización de leads, emails y tareas repetitivas',
      'Conexión con tus datos y herramientas (CRM, calendarios…)',
      'Uso de modelos de IA ya existentes mediante API',
    ],
    benefits: [
      'Atención al cliente disponible a cualquier hora',
      'Menos trabajo repetitivo para tu equipo',
      'Respuestas rápidas y leads mejor gestionados',
    ],
    tech: ['APIs de IA', 'Automatizaciones', 'Webhooks', 'React'],
    note: 'Importante: no entrenamos modelos de IA desde cero. Integramos y conectamos soluciones de IA existentes dentro de tu web y tus procesos.',
  },
];

export const getService = (id) => SERVICES.find((s) => s.id === id) || null;
