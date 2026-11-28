export type ProjectCategory = 'Todos' | 'Desarrollo web' | 'Automatización';

export interface SchematicNode {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
}

export interface SchematicEdge {
  from: string;
  to: string;
}

export interface ProjectItem {
  id: string;
  index: string;
  name: string;
  category: 'Desarrollo web' | 'Automatización';
  eyebrow: string;
  status: string;
  summary: string;
  details: string;
  scopeNote: string;
  stack: string[];
  github: string;
  image: string;
  imageAlt: string;
  accentHex: string;
  morphPreset: number;
  schematic: {
    nodes: SchematicNode[];
    edges: SchematicEdge[];
  };
}

export const PORTFOLIO_IDENTITY = {
  fullName: 'Sadek Ben Jouda Akil',
  heroDisplay: 'SADEK BEN JOUDA.',
  monogram: 's/b.',
  eyebrow: 'DESARROLLO WEB · AUTOMATIZACIÓN · IA',
  toplineLeft: 'SADEK BEN JOUDA AKIL / PORTFOLIO',
  toplineRight: 'UNA IDEA. MUCHAS POSIBILIDADES.',
  heroLead:
    'Desarrollo aplicaciones web y automatizaciones que resuelven problemas reales.',
  locationShort: 'CEUTA, ES',
  locationEdu: 'CEUTA, ESPAÑA · DAW 2026',
  email: 'sadekjoud@gmail.com',
  phone: '+34 616 863 398',
  phoneHref: 'tel:+34616863398',
  github: 'https://github.com/Sadek2110',
  footerMotto: 'HECHO CON CURIOSIDAD, DESDE CEUTA.',
};

export const ABOUT_DATA = {
  eyebrow: '02 / LA PERSONA DETRÁS DEL CÓDIGO',
  headline: 'Curiosidad. Código. Propósito.',
  bioParagraph1:
    'Soy Sadek, desarrollador web de Ceuta y titulado en Desarrollo de Aplicaciones Web (DAW 2026). Me gusta entender cómo funcionan las cosas y convertir problemas reales en herramientas que simplifican el día a día.',
  bioParagraph2:
    'Combino desarrollo web, automatización e inteligencia artificial para conectar ideas, servicios y personas. Ahora sigo profundizando en IA, infraestructura y ciberseguridad.',
  workflow: [
    {
      step: '01',
      title: 'Entender',
      description:
        'Analizar el problema real, identificar cuellos de botella y separar lo esencial del ruido técnico.',
      signal: 'DIAGNÓSTICO · REQUISITOS',
    },
    {
      step: '02',
      title: 'Diseñar',
      description:
        'Definir arquitectura, modelo de datos, contratos de API y una interfaz clara pensada para quien la usa.',
      signal: 'ARQUITECTURA · UX',
    },
    {
      step: '03',
      title: 'Construir',
      description:
        'Implementar frontend, backend y persistencia con código mantenible, tipado y listo para crecer.',
      signal: 'FULL-STACK · CALIDAD',
    },
    {
      step: '04',
      title: 'Automatizar',
      description:
        'Conectar flujos repetitivos, contenerizar con Docker y desplegar en infraestructura controlada.',
      signal: 'PLAYWRIGHT · N8N · DOCKER',
    },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'gymflow-ai',
    index: '01',
    name: 'GymFlow AI',
    category: 'Desarrollo web',
    eyebrow: 'APLICACIÓN WEB · FITNESS',
    status: 'En desarrollo',
    summary:
      'Del primer entrenamiento al siguiente objetivo. Rutinas, sesiones y progreso en un mismo lugar.',
    details:
      'Frontend mobile-first con Astro + islas React, API independiente en NestJS, modelado Prisma + PostgreSQL, registro de sesiones y panel de progreso; integración opcional con ReservaGym.',
    scopeNote:
      'Arquitectura desacoplada preparada para despliegue en contenedores con Docker y EasyPanel.',
    stack: ['Astro', 'React', 'NestJS', 'Prisma', 'PostgreSQL', 'Docker', 'EasyPanel'],
    github: 'https://github.com/Sadek2110/GymFlow',
    image: '/media/gymflow.jpg',
    imageAlt: 'Vista conceptual de GymFlow AI — aplicación web mobile-first de entrenamiento y progreso',
    accentHex: '#c6f277',
    morphPreset: 1,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Astro + React', sublabel: 'UI Mobile-First', x: 56, y: 78 },
        { id: 'n2', label: 'NestJS API', sublabel: 'REST · Auth', x: 210, y: 42 },
        { id: 'n3', label: 'Prisma + PG', sublabel: 'Datos y Progreso', x: 364, y: 78 },
        { id: 'n4', label: 'ReservaGym', sublabel: 'Hook opcional', x: 210, y: 122 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n2', to: 'n4' },
      ],
    },
  },
  {
    id: 'fastplay',
    index: '02',
    name: 'FastPlay',
    category: 'Desarrollo web',
    eyebrow: 'PROYECTO FINAL · DAW',
    status: 'Proyecto académico',
    summary:
      'Menos organización, más fútbol. Una plataforma para conectar equipos y competiciones locales.',
    details:
      'Arquitectura PHP MVC propia, vistas semánticas, SQLite con sentencias preparadas PDO, permisos por roles (usuarios, equipos, partidos, campos, ligas), autenticación y protección CSRF.',
    scopeNote:
      'Proyecto Final de Ciclo (DAW) enfocado en seguridad base, claridad estructural y cero dependencias pesadas.',
    stack: ['PHP', 'SQLite', 'JavaScript', 'MVC', 'PDO'],
    github: 'https://github.com/Sadek2110/TFG',
    image: '/media/fastplay.jpg',
    imageAlt: 'Vista conceptual de FastPlay — plataforma para equipos y competiciones locales de fútbol',
    accentHex: '#a8e6cf',
    morphPreset: 2,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Router + CSRF', sublabel: 'Sesión y Roles', x: 56, y: 78 },
        { id: 'n2', label: 'Controladores', sublabel: 'PHP MVC Propio', x: 210, y: 42 },
        { id: 'n3', label: 'SQLite + PDO', sublabel: 'Prepared Queries', x: 364, y: 78 },
        { id: 'n4', label: 'Vistas UI', sublabel: 'Ligas y Partidos', x: 210, y: 122 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n2', to: 'n4' },
      ],
    },
  },
  {
    id: 'reservagym',
    index: '03',
    name: 'ReservaGym',
    category: 'Automatización',
    eyebrow: 'API · AUTOMATIZACIÓN',
    status: 'Implementación documentada',
    summary:
      'Una tarea repetitiva, un flujo automático. Reservas deportivas conectadas con Playwright y n8n.',
    details:
      'API Express con autenticación por token, reserva automatizada con Playwright + Chromium, modo dry-run para pruebas seguras, Dockerfile e integración con n8n y EasyPanel.',
    scopeNote:
      'Diseñado para ejecución programada fiable, trazabilidad de intentos y entorno reproducible en Docker.',
    stack: ['Node.js', 'Express', 'Playwright', 'Docker', 'n8n'],
    github: 'https://github.com/Sadek2110/ReservaGym',
    image: '/media/reservagym.jpg',
    imageAlt: 'Vista conceptual de ReservaGym — flujo automatizado de reservas deportivas con Playwright y n8n',
    accentHex: '#d8ff66',
    morphPreset: 3,
    schematic: {
      nodes: [
        { id: 'n1', label: 'n8n Trigger', sublabel: 'Cron / Webhook', x: 56, y: 78 },
        { id: 'n2', label: 'Express API', sublabel: 'Token + Dry-Run', x: 210, y: 42 },
        { id: 'n3', label: 'Playwright', sublabel: 'Chromium Docker', x: 364, y: 78 },
        { id: 'n4', label: 'Confirmación', sublabel: 'Estado & Logs', x: 210, y: 122 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n3', to: 'n4' },
      ],
    },
  },
  {
    id: 'scrapperauto',
    index: '04',
    name: 'ScrapperAuto',
    category: 'Automatización',
    eyebrow: 'EXTRACCIÓN WEB · HERRAMIENTAS',
    status: 'Herramienta',
    summary:
      'De una web a información útil. Extracción de contenido y recursos como punto de partida para un rediseño.',
    details:
      'Scraper web rápido para extraer textos, datos de contacto e imágenes estructuradas como base de rediseño.',
    scopeNote:
      'Combina velocidad de Fastify y Cheerio con renderizado dinámico en Playwright cuando la página lo exige.',
    stack: ['Fastify', 'Playwright', 'Cheerio'],
    github: 'https://github.com/Sadek2110/ScrapperAuto',
    image: '/media/scrapperauto.jpg',
    imageAlt: 'Vista conceptual de ScrapperAuto — herramienta de extracción estructurada de contenido y recursos web',
    accentHex: '#e4f99b',
    morphPreset: 4,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Fastify API', sublabel: 'URL de entrada', x: 56, y: 78 },
        { id: 'n2', label: 'Playwright', sublabel: 'Render DOM', x: 210, y: 42 },
        { id: 'n3', label: 'Cheerio', sublabel: 'Parsing rápido', x: 210, y: 122 },
        { id: 'n4', label: 'JSON + Assets', sublabel: 'Base de rediseño', x: 364, y: 78 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n3', to: 'n4' },
      ],
    },
  },
  {
    id: 'quizjardineria',
    index: '05',
    name: 'QuizJardineria',
    category: 'Desarrollo web',
    eyebrow: 'EDUCACIÓN · CUESTIONARIOS',
    status: 'Plataforma web',
    summary:
      'Un espacio para crear cuestionarios, practicar y consultar resultados con perfiles de profesor y alumno.',
    details:
      'Plataforma educativa con gestión de cuestionarios, práctica interactiva y roles diferenciados de profesorado y alumnado.',
    scopeNote:
      'Tipado estricto con TypeScript y persistencia relacional en PostgreSQL gestionada con Prisma.',
    stack: ['Next.js', 'React', 'TypeScript', 'Prisma', 'PostgreSQL'],
    github: 'https://github.com/Sadek2110/QuizJardineria',
    image: '/media/quizjardineria.jpg',
    imageAlt: 'Vista conceptual de QuizJardineria — plataforma educativa de cuestionarios para profesorado y alumnado',
    accentHex: '#9be7a8',
    morphPreset: 5,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Next.js + TS', sublabel: 'Profesor / Alumno', x: 56, y: 78 },
        { id: 'n2', label: 'Motor Quiz', sublabel: 'Práctica y Notas', x: 210, y: 42 },
        { id: 'n3', label: 'Prisma ORM', sublabel: 'Esquema tipado', x: 210, y: 122 },
        { id: 'n4', label: 'PostgreSQL', sublabel: 'Resultados', x: 364, y: 78 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n3', to: 'n4' },
      ],
    },
  },
  {
    id: 'alsa-agencias',
    index: '06',
    name: 'ALSA · Gestión de agencias',
    category: 'Desarrollo web',
    eyebrow: 'GESTIÓN · APLICACIÓN WEB',
    status: 'Panel interno',
    summary:
      'Un panel de gestión para agencias de viajes y transporte marítimo, con área privada y comunicaciones por correo.',
    details:
      'Panel de gestión con área privada y flujos automáticos de correo (proyecto independiente sin relación comercial con la empresa ALSA).',
    scopeNote:
      'Proyecto independiente sin relación comercial con la empresa ALSA. Enfocado en operativa privada y notificaciones SMTP.',
    stack: ['Node.js', 'Express', 'PostgreSQL', 'Nodemailer'],
    github: 'https://github.com/Sadek2110/ALSA',
    image: '/media/alsa.jpg',
    imageAlt: 'Vista conceptual de ALSA · Gestión de agencias — panel interno para agencias de viajes y transporte marítimo',
    accentHex: '#b6e28e',
    morphPreset: 6,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Área Privada', sublabel: 'Acceso Agencias', x: 56, y: 78 },
        { id: 'n2', label: 'Express Core', sublabel: 'Operativa Marítima', x: 210, y: 42 },
        { id: 'n3', label: 'PostgreSQL', sublabel: 'Registros', x: 364, y: 52 },
        { id: 'n4', label: 'Nodemailer', sublabel: 'Envíos SMTP', x: 364, y: 112 },
      ],
      edges: [
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'n3' },
        { from: 'n2', to: 'n4' },
      ],
    },
  },
];

export const PIPELINE_STAGES = [
  {
    code: '01 / ORIGEN',
    title: 'Git + GitHub',
    description:
      'Control de versiones limpio, ramas separadas y repositorio como única fuente de verdad.',
    ringTag: 'ANILLO INTERIOR',
  },
  {
    code: '02 / EMPAQUETADO',
    title: 'Docker',
    description:
      'Imágenes reproducibles, dependencias aisladas y el mismo comportamiento en local que en producción.',
    ringTag: 'ANILLO MEDIO',
  },
  {
    code: '03 / DESPLIEGUE',
    title: 'VPS + EasyPanel',
    description:
      'Servicios publicados con dominio, HTTPS, variables de entorno seguras y logs accesibles.',
    ringTag: 'ANILLO EXTERIOR',
  },
];

export const TOPOLOGIES = {
  gymflow: {
    id: 'gymflow' as const,
    name: 'GymFlow AI',
    badge: 'FULL-STACK DESACOPLADO',
    caption: 'Flujo de arquitectura multi-servicio empaquetado para producción en VPS.',
    steps: [
      { code: '01', title: 'Cliente Web', tech: 'Astro + Islas React', detail: 'Mobile-first, carga ligera' },
      { code: '02', title: 'API de Negocio', tech: 'NestJS + JWT', detail: 'Rutinas, sesiones y métricas' },
      { code: '03', title: 'Persistencia', tech: 'Prisma + PostgreSQL', detail: 'Esquema relacional migrado' },
      { code: '04', title: 'Despliegue', tech: 'Docker + EasyPanel', detail: 'Contenedores y HTTPS en VPS' },
    ],
    telemetryLogs: [
      { service: 'astro-web', status: '200 OK', metric: '9ms · SSR/Islands' },
      { service: 'nestjs-api', status: '200 OK', metric: '14ms · JWT verified' },
      { service: 'postgres-16', status: 'healthy', metric: 'Prisma pool 4/20' },
      { service: 'easypanel-tls', status: 'active', metric: 'HTTPS · auto-renew' },
      { service: 'docker-stack', status: 'running', metric: 'uptime 99.9% · VPS' },
    ],
  },
  reservagym: {
    id: 'reservagym' as const,
    name: 'ReservaGym',
    badge: 'PIPELINE DE AUTOMATIZACIÓN',
    caption: 'Orquestación desatendida de reservas con control por token y modo dry-run.',
    steps: [
      { code: '01', title: 'Orquestador', tech: 'n8n + Webhooks', detail: 'Disparador horario y reintentos' },
      { code: '02', title: 'Puerta API', tech: 'Node.js + Express', detail: 'Validación por token y dry-run' },
      { code: '03', title: 'Ejecución Browser', tech: 'Playwright + Chromium', detail: 'Navegación headless automatizada' },
      { code: '04', title: 'Infraestructura', tech: 'Dockerfile + EasyPanel', detail: 'Aislamiento y trazabilidad en VPS' },
    ],
    telemetryLogs: [
      { service: 'n8n-webhook', status: 'queued → 200 OK', metric: 'cron 07:00 CET' },
      { service: 'express-auth', status: 'token valid', metric: '3ms · header check' },
      { service: 'playwright-worker', status: 'dry-run passed', metric: 'Chromium headless' },
      { service: 'docker-runner', status: 'healthy', metric: 'mem 148MB · isolated' },
      { service: 'easypanel-logs', status: 'synced', metric: 'trace #rg-204 OK' },
    ],
  },
};

export const TOOLBOX_GROUPS = [
  {
    index: '01',
    title: 'Desarrollo web',
    items: [
      'Astro',
      'React',
      'TypeScript',
      'JavaScript',
      'PHP',
      'Node.js',
      'NestJS',
      'Next.js',
      'Prisma',
      'PostgreSQL',
      'SQLite',
    ],
  },
  {
    index: '02',
    title: 'Automatización',
    items: [
      'Playwright',
      'n8n',
      'APIs REST',
      'Webhooks',
      'Express',
      'Fastify',
      'Cheerio',
    ],
  },
  {
    index: '03',
    title: 'Despliegue',
    items: [
      'Docker',
      'Docker Compose',
      'EasyPanel',
      'Git',
      'GitHub',
      'VPS',
    ],
  },
];

export const CHAPTERS = [
  { id: 'inicio', code: '01', label: 'Inicio' },
  { id: 'sobre-mi', code: '02', label: 'Sobre mí' },
  { id: 'proyectos', code: '03', label: 'Proyectos' },
  { id: 'enfoque', code: '04', label: 'Enfoque' },
  { id: 'contacto', code: '05', label: 'Hablemos' },
];
