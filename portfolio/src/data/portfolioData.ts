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
  eyebrow: 'DESARROLLO WEB · AUTOMATIZACIÓN · DOCKER',
  toplineLeft: 'SADEK BEN JOUDA AKIL / PORTFOLIO',
  toplineRight: '6 PROYECTOS CON CÓDIGO EN GITHUB',
  heroLead:
    'Desarrollo aplicaciones web, APIs y automatizaciones con Playwright y n8n, desplegadas con Docker en VPS.',
  locationShort: 'CEUTA, ES',
  locationEdu: 'CEUTA, ESPAÑA · DAW 2026',
  email: 'sadekjoud@gmail.com',
  phone: '+34 616 863 398',
  phoneHref: 'tel:+34616863398',
  github: 'https://github.com/Sadek2110',
  footerMotto: 'ESCRITO Y DESPLEGADO DESDE CEUTA.',
};

export const ABOUT_DATA = {
  eyebrow: '02 / SOBRE MÍ',
  headline: 'Programo apps web y automatizo tareas.',
  bioParagraph1:
    'Soy Sadek, desarrollador web de Ceuta y titulado en Desarrollo de Aplicaciones Web (DAW 2026). Construyo aplicaciones completas, desde paneles de gestión y plataformas con roles hasta apps de entrenamiento.',
  bioParagraph2:
    'También integro automatización e inteligencia artificial para resolver tareas repetitivas, como reservas programadas o extracción de datos con Playwright, n8n y Docker. Ahora sigo profundizando en IA, infraestructura y ciberseguridad.',
  workflow: [
    {
      step: '01',
      title: 'Entender',
      description:
        'Antes de escribir código, aclaro qué problema hay que resolver, quién lo va a usar y qué necesita estar listo primero.',
      signal: 'REQUISITOS · ALCANCE',
    },
    {
      step: '02',
      title: 'Diseñar',
      description:
        'Trazo el modelo de datos, los endpoints, los permisos por rol y las pantallas principales del proyecto.',
      signal: 'DATOS · API · INTERFAZ',
    },
    {
      step: '03',
      title: 'Construir',
      description:
        'Programo la interfaz, la API y la base de datos cuidando el tipado, las validaciones y el control de errores.',
      signal: 'FRONTEND · BACKEND · DATOS',
    },
    {
      step: '04',
      title: 'Automatizar',
      description:
        'Conecto flujos con Playwright y n8n para eliminar trabajo manual, empaqueto en Docker y despliego el servicio en VPS.',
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
    eyebrow: 'APLICACIÓN WEB · ENTRENAMIENTO',
    status: 'En desarrollo',
    summary:
      'App web móvil para crear rutinas, anotar cada sesión de entrenamiento y revisar tu progreso.',
    details:
      'La interfaz está pensada para usarla desde el móvil con Astro e islas React y consume una API independiente en NestJS. Los datos de rutinas, sesiones y evolución se guardan en PostgreSQL mediante Prisma, con una integración opcional con ReservaGym.',
    scopeNote:
      'Frontend y backend van desacoplados y empaquetados en Docker, listos para desplegarse como servicios separados en EasyPanel.',
    stack: ['Astro', 'React', 'NestJS', 'Prisma', 'PostgreSQL', 'Docker', 'EasyPanel'],
    github: 'https://github.com/Sadek2110/GymFlow',
    image: '/media/gymflow.jpg',
    imageAlt:
      'Ilustración de GymFlow AI: teléfono móvil con gráficas de progreso y pulso en tonos oscuros y verde lima',
    accentHex: '#c6f277',
    morphPreset: 1,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Astro + React', sublabel: 'Interfaz móvil', x: 56, y: 78 },
        { id: 'n2', label: 'NestJS API', sublabel: 'REST · Auth', x: 210, y: 42 },
        { id: 'n3', label: 'Prisma + PG', sublabel: 'Sesiones y datos', x: 364, y: 78 },
        { id: 'n4', label: 'ReservaGym', sublabel: 'Conexión opcional', x: 210, y: 122 },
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
      'Aplicación web para gestionar equipos, campos, partidos y ligas de fútbol local desde un mismo panel.',
    details:
      'Construida en PHP con una arquitectura MVC propia y vistas semánticas, sobre SQLite con consultas preparadas mediante PDO. Incluye inicio de sesión, protección CSRF y permisos por rol para administrar usuarios, equipos, partidos, campos y ligas.',
    scopeNote:
      'Proyecto final del ciclo DAW, desarrollado sin dependencias pesadas para poner el foco en la seguridad base y en una estructura clara.',
    stack: ['PHP', 'SQLite', 'JavaScript', 'MVC', 'PDO'],
    github: 'https://github.com/Sadek2110/TFG',
    image: '/media/fastplay.jpg',
    imageAlt:
      'Ilustración de FastPlay: vista aérea de un campo de fútbol nocturno con nodos y líneas tácticas en verde lima',
    accentHex: '#a8e6cf',
    morphPreset: 2,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Router + CSRF', sublabel: 'Sesión y roles', x: 56, y: 78 },
        { id: 'n2', label: 'Controladores', sublabel: 'PHP MVC propio', x: 210, y: 42 },
        { id: 'n3', label: 'SQLite + PDO', sublabel: 'Consultas PDO', x: 364, y: 78 },
        { id: 'n4', label: 'Vistas UI', sublabel: 'Ligas y partidos', x: 210, y: 122 },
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
    status: 'API documentada',
    summary:
      'Servicio que automatiza reservas deportivas con Playwright y n8n para no hacer el proceso a mano.',
    details:
      'Expone una API en Express protegida por token que dispara la reserva en un navegador Chromium controlado con Playwright. Incluye un modo dry-run para hacer pruebas sin confirmar la plaza, Dockerfile e integración directa con n8n y EasyPanel.',
    scopeNote:
      'Pensado para ejecutarse de forma programada en un contenedor Docker reproducible, guardando el rastro de cada intento.',
    stack: ['Node.js', 'Express', 'Playwright', 'Docker', 'n8n'],
    github: 'https://github.com/Sadek2110/ReservaGym',
    image: '/media/reservagym.jpg',
    imageAlt:
      'Ilustración de ReservaGym: paneles y nodos conectados por líneas luminosas que representan un flujo horario automático',
    accentHex: '#d8ff66',
    morphPreset: 3,
    schematic: {
      nodes: [
        { id: 'n1', label: 'n8n Trigger', sublabel: 'Cron / Webhook', x: 56, y: 78 },
        { id: 'n2', label: 'Express API', sublabel: 'Token y dry-run', x: 210, y: 42 },
        { id: 'n3', label: 'Playwright', sublabel: 'Chromium Docker', x: 364, y: 78 },
        { id: 'n4', label: 'Confirmación', sublabel: 'Estado y logs', x: 210, y: 122 },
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
    eyebrow: 'EXTRACCIÓN WEB · HERRAMIENTA',
    status: 'Herramienta',
    summary:
      'Extrae textos, datos de contacto e imágenes de una web para preparar la base de un rediseño.',
    details:
      'Recibe una URL mediante una API en Fastify y devuelve textos, datos de contacto e imágenes ya estructurados, sin tener que recopilarlos a mano antes de rediseñar una página.',
    scopeNote:
      'Usa Cheerio para analizar HTML estático con rapidez y recurre a Playwright cuando la página necesita renderizado dinámico.',
    stack: ['Fastify', 'Playwright', 'Cheerio'],
    github: 'https://github.com/Sadek2110/ScrapperAuto',
    image: '/media/scrapperauto.jpg',
    imageAlt:
      'Ilustración de ScrapperAuto: capas translúcidas con bloques de contenido estructurado sobre fondo oscuro',
    accentHex: '#e4f99b',
    morphPreset: 4,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Fastify API', sublabel: 'URL de entrada', x: 56, y: 78 },
        { id: 'n2', label: 'Playwright', sublabel: 'Renderizado DOM', x: 210, y: 42 },
        { id: 'n3', label: 'Cheerio', sublabel: 'Extracción HTML', x: 210, y: 122 },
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
    status: 'Aplicación web',
    summary:
      'Web educativa donde el profesorado crea cuestionarios y el alumnado practica y consulta sus resultados.',
    details:
      'Desarrollada con Next.js, React y TypeScript, separa el acceso en dos perfiles: el profesorado gestiona preguntas y cuestionarios, mientras el alumnado realiza pruebas interactivas y revisa sus notas.',
    scopeNote:
      'Todo el modelo de datos está tipado con TypeScript y se guarda en PostgreSQL a través de Prisma.',
    stack: ['Next.js', 'React', 'TypeScript', 'Prisma', 'PostgreSQL'],
    github: 'https://github.com/Sadek2110/QuizJardineria',
    image: '/media/quizjardineria.jpg',
    imageAlt:
      'Ilustración de QuizJardineria: hojas con gotas de agua y una ficha botánica translúcida de Olea europaea',
    accentHex: '#9be7a8',
    morphPreset: 5,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Next.js + TS', sublabel: 'Profesor / Alumno', x: 56, y: 78 },
        { id: 'n2', label: 'Motor Quiz', sublabel: 'Práctica y notas', x: 210, y: 42 },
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
      'Panel privado para agencias de viajes y transporte marítimo con gestión de registros y envíos por correo.',
    details:
      'Construido con Node.js, Express y PostgreSQL, ofrece acceso privado para la operativa de agencias y automatiza el envío de correos electrónicos mediante Nodemailer. Proyecto independiente sin relación comercial con la empresa ALSA.',
    scopeNote:
      'Proyecto independiente sin relación comercial con la empresa ALSA. Centrado en el acceso privado de agencias y las notificaciones por SMTP.',
    stack: ['Node.js', 'Express', 'PostgreSQL', 'Nodemailer'],
    github: 'https://github.com/Sadek2110/ALSA',
    image: '/media/alsa.jpg',
    imageAlt:
      'Ilustración de ALSA · Gestión de agencias: rutas marítimas luminosas cruzando un estrecho nocturno entre dos costas',
    accentHex: '#b6e28e',
    morphPreset: 6,
    schematic: {
      nodes: [
        { id: 'n1', label: 'Área Privada', sublabel: 'Acceso agencias', x: 56, y: 78 },
        { id: 'n2', label: 'Express Core', sublabel: 'Operativa marítima', x: 210, y: 42 },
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
    code: '01 / CÓDIGO',
    title: 'Git + GitHub',
    description:
      'Cada proyecto parte de un repositorio ordenado en GitHub, listo para revisar cambios y arrancar en cualquier equipo.',
    ringTag: 'ANILLO INTERIOR',
  },
  {
    code: '02 / EMPAQUETADO',
    title: 'Docker',
    description:
      'Empaqueto cada servicio en contenedores para que se comporte igual en mi equipo que en el servidor.',
    ringTag: 'ANILLO MEDIO',
  },
  {
    code: '03 / DESPLIEGUE',
    title: 'VPS + EasyPanel',
    description:
      'Publico cada contenedor en un VPS con EasyPanel: dominio propio, HTTPS, secretos aparte y logs a mano para depurar.',
    ringTag: 'ANILLO EXTERIOR',
  },
];

export const TOPOLOGIES = {
  gymflow: {
    id: 'gymflow' as const,
    name: 'GymFlow AI',
    badge: 'WEB + API SEPARADOS',
    caption: 'Frontend, API y base de datos en contenedores separados sobre un VPS.',
    steps: [
      { code: '01', title: 'Frontend', tech: 'Astro + Islas React', detail: 'Pensado para móvil y carga rápida' },
      { code: '02', title: 'API y usuarios', tech: 'NestJS + JWT', detail: 'Sesiones, rutinas y progreso' },
      { code: '03', title: 'Base de datos', tech: 'Prisma + PostgreSQL', detail: 'Tablas y migraciones tipadas' },
      { code: '04', title: 'Servidor', tech: 'Docker + EasyPanel', detail: 'Contenedores con dominio y HTTPS' },
    ],
    telemetryLogs: [
      { service: 'astro-web', status: 'ready', metric: 'SSR + islas React' },
      { service: 'nestjs-api', status: 'ready', metric: 'REST + auth JWT' },
      { service: 'postgres', status: 'healthy', metric: 'Migraciones Prisma' },
      { service: 'easypanel-tls', status: 'active', metric: 'HTTPS automático' },
      { service: 'docker-stack', status: 'running', metric: 'Contenedores en VPS' },
    ],
  },
  reservagym: {
    id: 'reservagym' as const,
    name: 'ReservaGym',
    badge: 'RESERVAS AUTOMATIZADAS',
    caption: 'Reservas programadas con acceso por token y modo dry-run para pruebas.',
    steps: [
      { code: '01', title: 'Disparador', tech: 'n8n + Webhooks', detail: 'Ejecución programada y reintentos' },
      { code: '02', title: 'API de control', tech: 'Node.js + Express', detail: 'Acceso por token y pruebas en dry-run' },
      { code: '03', title: 'Navegador automático', tech: 'Playwright + Chromium', detail: 'Completa la reserva en modo headless' },
      { code: '04', title: 'Contenedor en VPS', tech: 'Dockerfile + EasyPanel', detail: 'Entorno aislado y registro de intentos' },
    ],
    telemetryLogs: [
      { service: 'n8n-webhook', status: 'ready', metric: 'Disparador programado' },
      { service: 'express-auth', status: 'ready', metric: 'Verificación por token' },
      { service: 'playwright-worker', status: 'ready', metric: 'Chromium headless + dry-run' },
      { service: 'docker-runner', status: 'healthy', metric: 'Contenedor aislado' },
      { service: 'easypanel-logs', status: 'active', metric: 'Registro de intentos en VPS' },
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
    title: 'Automatización y APIs',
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
  { id: 'contacto', code: '05', label: 'Contacto' },
];
