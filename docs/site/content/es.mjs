export default {
  name: 'Moul Ballon',
  meta: {
    title: 'Partidos de fútbol y reserva de pistas en Marruecos',
    description:
      'Encuentra un partido cerca de ti, reserva una pista por horas y mantén unido a tu equipo. Una aplicación libre y gratuita para Marruecos, en francés, inglés, árabe y español.',
    tagline: 'Moul ballon es quien trae el balón. Esta aplicación trae todo lo demás.',
  },
  hero: {
    title: 'Queda una plaza. Es la tuya.',
    lead: 'Moul Ballon te encuentra partido para esta noche, reserva la pista y reúne a tu equipo a la hora, en doce ciudades de Marruecos.',
    cta: 'Ver cómo funciona',
    cta2: 'Instalarla en tu equipo',
  },
  strip: [
    'Tánger',
    'Casablanca',
    'Rabat',
    'Marrakech',
    'Agadir',
    'Fez',
    'Mequinez',
    'Uchda',
    'Tetuán',
    'Kenitra',
    '5 contra 5',
    '6 contra 6',
    '7 contra 7',
    '11 contra 11',
  ],
  steps: {
    title: 'Del sofá al saque inicial',
    lead: 'Son pantallas reales, tomadas de la aplicación con sus datos de demostración.',
    items: [
      [
        'Encuentra un partido',
        'Partidos abiertos cerca de ti, por día, formato y nivel. La barra muestra quién está dentro; el tramo naranja es la plaza libre.',
      ],
      [
        'Únete con un toque',
        'Cuándo, dónde, cuánto y con quién. Si está completo, ponte en la lista de espera.',
      ],
      [
        'O reserva la pista',
        'Mira las horas libres del día, toma hasta tres seguidas y paga en el sitio o con tarjeta.',
      ],
      [
        'Reúne al equipo',
        'Un grupo tiene sus miembros, un enlace de invitación y un partido semanal que se programa solo.',
      ],
      [
        'No pierdas el hilo',
        'Tus partidos, reservas y contactos en un mismo lugar, con un aviso dos horas antes de empezar.',
      ],
    ],
  },
  play: {
    title: 'Completa el equipo',
    text: 'Cada partido de la aplicación tiene esta barra: un tramo por jugador, y el naranja para la próxima plaza libre. Toca el campo y completa los diez.',
    left: 'Plazas libres: {n}',
    full: 'Completo. ¡A jugar!',
    you: 'Tú',
    spot: 'Plaza',
  },
  features: {
    title: 'Todo lo que rodea al partido',
    items: [
      [
        'Partidos, en lista o en mapa',
        'Filtra por ciudad, día, formato y nivel, o mira a tu alrededor. Organiza el tuyo en un minuto.',
      ],
      ['Pistas por horas', 'Las horas libres de verdad, sin llamadas ni reservas dobles.'],
      [
        'Grupos que funcionan solos',
        'Los partidos de la semana se crean por su cuenta, y los miembros confirman.',
      ],
      [
        'Un panel para las instalaciones',
        'Pistas, precios, horarios, cierres, fotos, reservas e ingresos de un vistazo.',
      ],
      [
        'Jugadores de confianza',
        'Perfiles con posición y nivel, contactos y recomendaciones de quienes jugaron contigo.',
      ],
      ['Efectivo o tarjeta', 'Paga en el sitio, o en línea con CMI, la pasarela de pago marroquí.'],
      [
        'Hecha para la banda',
        'Funciona desde 360 píxeles de ancho, se añade a la pantalla de inicio, y los formularios van antes que JavaScript.',
      ],
    ],
  },
  langs: {
    title: 'Cuatro idiomas, en ambos sentidos',
    text: 'Francés, inglés, árabe y español. El árabe no es una traducción puesta encima: toda la página se da la vuelta.',
  },
  cases: {
    title: 'Para quién es',
    items: [
      {
        who: 'Jugadores',
        title: 'Nuevo en la ciudad, libre el jueves',
        points: [
          'Ver los partidos abiertos de su ciudad',
          'Apuntarse con su nivel y posición',
          'Recibir un aviso antes de empezar',
        ],
      },
      {
        who: 'Organizadores',
        title: 'Harto de perseguir a diez personas',
        points: [
          'Compartir un solo enlace',
          'Dejar que la lista de espera cubra las bajas',
          'Programar el mismo partido cada semana',
        ],
      },
      {
        who: 'Dueños de pistas',
        title: 'Pista vacía a las 18, dos llamadas a las 20',
        points: [
          'Publicar horarios y precios',
          'Recibir reservas que no chocan',
          'Seguir reservas e ingresos',
        ],
      },
    ],
  },
  tryit: {
    title: 'Pruébala en tu equipo',
    text: 'Una orden arranca la base de datos, la API y la web, con ocho instalaciones y ocho partidos. Solo necesitas Docker.',
    cta: 'Seguir el tutorial',
    after:
      'Entra como yassine@moulballon.test (jugador), owner@moulballon.test (dueño) o admin@moulballon.test. La contraseña es demo-password.',
  },
  next: { tech: 'Cómo está hecha', contribute: 'Participar', docs: 'Leer las guías' },
  tech: {
    title: 'Pocas piezas, reglas firmes',
    lead: 'Un binario Go, una base PostgreSQL y una web renderizada en el servidor. Las reglas que importan las garantiza la propia base de datos.',
    facts: [
      ['{endpoints}', 'rutas de API, todas en el contrato'],
      ['1', 'binario para la API, el worker y las órdenes'],
      ['0', 'reservas dobles posibles'],
      ['4', 'idiomas, comprobados con tests'],
    ],
    flow: {
      title: 'Sigue una petición',
      text: 'Elige una situación y mira qué parte del sistema trabaja.',
      nodes: {
        browser: 'HTML y formularios',
        client: 'Cualquier cliente HTTP',
        web: 'Genera páginas, guarda la sesión',
        api: 'Dueña de los datos y las reglas',
        worker: 'Tareas en segundo plano',
        db: 'Datos, restricciones, cola de tareas',
        cmi: 'Pagos con tarjeta',
        push: 'FCM, APNs o Web Push',
        files: 'Fotos de las instalaciones',
      },
      flows: [
        {
          name: 'Unirse a un partido',
          steps: [
            [
              'browser',
              'El jugador toca Unirse. Es un formulario normal: funciona sin JavaScript.',
            ],
            ['web', 'SvelteKit lee el token de una cookie httpOnly y llama a la API.'],
            ['api', 'La API comprueba la sesión, el nivel y el estado del partido.'],
            ['db', 'Una transacción toma la plaza, o la siguiente de la lista de espera.'],
          ],
        },
        {
          name: 'Pagar una pista',
          steps: [
            ['api', 'La reserva se crea y guarda la hora durante 15 minutos.'],
            [
              'cmi',
              'El jugador paga en la página de CMI. Ningún número de tarjeta pasa por Moul Ballon.',
            ],
            ['api', 'CMI responde con un resultado firmado y la API verifica la firma.'],
            ['db', 'La reserva queda confirmada. Las horas sin pagar se liberan cada minuto.'],
          ],
        },
        {
          name: 'Enviar un aviso',
          steps: [
            ['worker', 'Cada minuto, el worker busca los partidos que empiezan en dos horas.'],
            ['db', 'Los reserva en SQL, así varios workers nunca lo envían dos veces.'],
            ['worker', 'La notificación se guarda y se firma para el envío.'],
            ['push', 'Tu pasarela recibe un webhook y habla con el servicio push del teléfono.'],
          ],
        },
      ],
    },
    decisions: {
      title: 'Decisiones, con su precio',
      items: [
        [
          'PostgreSQL hace lo difícil',
          'Una restricción de exclusión impide reservas que se solapan, incluso en el mismo instante. La búsqueda por distancia y el reparto de tareas también son SQL, así que la API no guarda estado.',
          'El proyecto depende de PostgreSQL 18, y su SQL se escribe a mano.',
        ],
        [
          'Un binario, varios papeles',
          'Un despliegue pequeño usa un contenedor. Uno mayor usa la misma imagen como API y como worker.',
          'Los dos papeles se publican siempre juntos.',
        ],
        [
          'Primero el contrato',
          'El archivo OpenAPI es la referencia. Los tests fallan si falta una ruta, y los tipos de la web salen de él.',
          'Cada cambio de API empieza editando YAML.',
        ],
        [
          'La web no tiene privilegios',
          'Es un cliente de la API pública, sin acceso a la base ni rutas privadas. Otro cliente puede hacer todo lo que hace.',
          'Cada página hace una llamada más, dentro del servidor.',
        ],
        [
          'Push por tu propia pasarela',
          'La API firma un webhook y ahí se detiene. Los SDK de los proveedores y sus credenciales quedan fuera.',
          'Tú mantienes una pasarela pequeña; hay un ejemplo probado en el repositorio.',
        ],
        [
          'Las ciudades son filas',
          'Doce regiones y unas cuarenta ciudades vienen con las migraciones. Un administrador abre una con un clic, y un segundo país no necesita otro esquema.',
          'Los nombres y coordenadas son datos que hay que mantener.',
        ],
      ],
    },
    stack: {
      title: 'Las tecnologías',
      parts: {
        api: [
          'API y worker',
          'Rutas con la biblioteca estándar, SQL escrito a mano y migraciones dentro del binario.',
        ],
        db: [
          'Base de datos',
          'El único servicio con estado. Las extensiones son las que trae cualquier PostgreSQL.',
        ],
        web: [
          'Web',
          'Renderizada en el servidor, con acciones de formulario. Los mapas solo se cargan donde hay uno.',
        ],
        contract: [
          'Contrato de la API',
          'Un solo archivo, revisado, del que salen los tipos del cliente web.',
        ],
        tests: [
          'Tests',
          'La API se prueba con una base real, y los navegadores recorren todo el sistema.',
        ],
        ops: [
          'Entrega',
          'Imágenes para amd64 y arm64, un control de salud en cada una y un solo archivo Compose.',
        ],
      },
    },
    integrations: {
      title: 'Con qué se conecta',
      items: [
        [
          'CMI',
          'Pagos con tarjeta en Marruecos. Un entorno de pruebas simula la pasarela en desarrollo y se niega a funcionar en producción.',
        ],
        ['Webhook push', 'Un JSON firmado por notificación, listo para FCM, APNs o Web Push.'],
        [
          'Almacenamiento compatible con S3',
          'Las fotos en disco por defecto, o en cualquier servicio S3 cuando hay varios servidores.',
        ],
        ['SMTP', 'Para recuperar la contraseña, con cualquier proveedor de correo.'],
        [
          'OpenFreeMap',
          'Mapas libres con MapLibre, que puedes cambiar por tu propia URL de estilo.',
        ],
        [
          'Tu aplicación',
          'La API es pública y está documentada. Una app móvil o un script puede usarla igual que la web.',
        ],
      ],
    },
    api: {
      title: 'Una API que se lee',
      text: 'JSON sobre HTTP, códigos de error estables, horas en UTC y dinero en céntimos. Ver partidos y pistas no requiere cuenta.',
    },
    quality: {
      title: 'Lo que asegura la calidad',
      items: [
        [
          'Contraseñas y sesiones',
          'Hashes Argon2id, tokens de acceso de 15 minutos y tokens de renovación que cambian en cada uso. Reutilizar uno cierra la sesión en todas partes.',
        ],
        [
          'Límites por visitante',
          'El acceso y el registro se limitan por dirección, también detrás de la web.',
        ],
        [
          'Tests sobre lo real',
          'Los tests de la API usan PostgreSQL, no un simulacro, con el detector de carreras de Go.',
        ],
        [
          'Navegadores en cada pull request',
          'Playwright se registra, reserva y cancela, en ordenador y en móvil, contra el sistema en Docker.',
        ],
        [
          'Legible para todos',
          'El contraste cumple WCAG AA, todo se usa con teclado y la página se invierte en árabe.',
        ],
        [
          'Ejemplos que no caducan',
          'La CI ejecuta el cliente de API y la pasarela push contra el sistema.',
        ],
      ],
    },
    scale: {
      title: 'Crece cuando hace falta',
      text: 'Las mismas imágenes van de un servidor pequeño a un clúster. No hay que reescribir nada por el camino.',
      items: [
        ['Un servidor', 'Docker Compose, todo en una sola máquina.'],
        [
          'Servicios gestionados',
          'Una base gestionada, S3 para las fotos, varias API y un worker aparte.',
        ],
        [
          'Mucho tráfico',
          'Una réplica de lectura, una CDN y una caché, solo si las medidas lo piden.',
        ],
      ],
    },
  },
  contribute: {
    title: 'Trae tu balón',
    lead: 'Corrige una frase, añade una ciudad, crea una función. El proyecto se entiende en una tarde.',
    stepsTitle: 'Tu primer cambio',
    steps: [
      [
        'Descarga el código',
        'Necesitas Go 1.27, Node.js 24 con pnpm, y Docker para la base de datos.',
      ],
      ['Arranca la aplicación', 'Cada orden en su terminal. La web se recarga mientras escribes.'],
      ['Pasa las comprobaciones', 'Las mismas que la CI: formato, linters, tipos y tests.'],
      [
        'Abre una pull request',
        'Trabaja en una rama y usa Conventional Commits. La CI ejecuta en ella todo el sistema.',
      ],
    ],
    waysTitle: 'Formas de ayudar',
    ways: [
      [
        'Escribir una función',
        'La tercera parte del tutorial añade una, de la base de datos a la página.',
      ],
      ['Mejorar una traducción', 'Cada idioma es un archivo. Un test avisa si falta algo.'],
      ['Informar de un problema', 'Di qué hiciste, qué esperabas y qué pasó.'],
      [
        'Informar de una vulnerabilidad',
        'En privado, por favor. La política de seguridad explica cómo.',
      ],
    ],
  },
  docs: {
    tutorial: ['Tutorial', 'Cuatro partes cortas, del primer arranque a la primera pull request'],
    'tutorial-1': ['1. Saque inicial', 'Arrancar la aplicación y conocerla en cada papel'],
    'tutorial-2': ['2. Sigue el balón', 'Seguir una reserva a través del código'],
    'tutorial-3': ['3. Tu primer gol', 'Crear una pequeña función de principio a fin'],
    'tutorial-4': ['4. Tras el pitido final', 'Repasar lo aprendido y elegir lo siguiente'],
    architecture: ['Arquitectura', 'Las partes, los datos y las decisiones'],
    design: ['Sistema de diseño', 'Logo, colores, tipografía y accesibilidad'],
    scaling: ['Escalado y alojamiento', 'Tres etapas, dónde alojar cada parte y costes'],
    development: ['Desarrollo', 'Instalar, probar, depurar y cambiar la API'],
    configuration: ['Configuración', 'Cada ajuste, su valor por defecto y su uso'],
    deployment: ['Despliegue', 'Publicar con HTTPS, copias de seguridad y actualizaciones'],
    api: ['Usar la API', 'Iniciar sesión, paginar, tratar errores'],
    payments: ['Pagos', 'Efectivo, entorno de pruebas y CMI'],
    'push-notifications': ['Notificaciones push', 'El webhook, su firma y los reintentos'],
    examples: ['Ejemplos', 'Qué hay en la carpeta y cómo ejecutarlo'],
    'example-api-client': [
      'Cliente de API',
      'Un script que se registra, reserva y recibe un aviso',
    ],
    'example-push-gateway': ['Pasarela push', 'Un pequeño servicio Go que recibe notificaciones'],
    contributing: ['Guía de contribución', 'Ramas, commits, revisiones y tests'],
    'code-of-conduct': ['Código de conducta', 'Cómo nos tratamos'],
    security: ['Política de seguridad', 'Informar de una vulnerabilidad en privado'],
    changelog: ['Registro de cambios', 'Qué cambió, versión a versión'],
  },
};
