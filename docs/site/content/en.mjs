export default {
  name: 'Moul Ballon',
  meta: {
    title: 'Pickup football and pitch booking in Morocco',
    description:
      'Find a football game near you, book a pitch by the hour and keep your crew together. A free, open source app for Morocco, in French, English, Arabic and Spanish.',
    tagline: 'Moul ballon is the one who brings the ball. This app brings everything else.',
  },
  hero: {
    title: 'One spot left. It’s yours.',
    lead: 'Moul Ballon finds you a game tonight, books the pitch and gets your crew there on time, in twelve Moroccan cities.',
    cta: 'See it work',
    cta2: 'Run it yourself',
  },
  strip: [
    'Tangier',
    'Casablanca',
    'Rabat',
    'Marrakech',
    'Agadir',
    'Fès',
    'Meknès',
    'Oujda',
    'Tétouan',
    'Kénitra',
    '5v5',
    '6v6',
    '7v7',
    '11v11',
  ],
  steps: {
    title: 'From the sofa to kick-off',
    lead: 'These are real screens, taken from the app with its demo data.',
    items: [
      [
        'Find a game',
        'Open games near you, by day, format and level. The bar shows who is in, and the orange segment is the free spot.',
      ],
      [
        'Join in one tap',
        'When, where, how much and with whom. If the game is full, take a place on the waiting list.',
      ],
      [
        'Or book the pitch',
        'See the free slots for the day, keep up to three in a row, and pay at the venue or by card.',
      ],
      [
        'Bring the crew',
        'A group has its members, an invite link and a weekly game that schedules itself.',
      ],
      [
        'Keep track',
        'Your games, bookings and connections in one place, with a reminder two hours before kick-off.',
      ],
    ],
  },
  play: {
    title: 'Fill the team',
    text: 'Every game in the app has this bar: one segment per player, and orange for the next free spot. Tap the pitch and complete the ten.',
    left: 'Spots left: {n}',
    full: 'Full. Game on!',
    you: 'You',
    spot: 'Spot',
  },
  features: {
    title: 'Everything around the ninety minutes',
    items: [
      [
        'Games, on a list or a map',
        'Filter by city, day, format and level, or look around you. Organise your own in a minute.',
      ],
      ['Pitches by the hour', 'Real free slots, no phone calls, no double booking.'],
      ['Groups that run themselves', 'Weekly games are created on their own, and members confirm.'],
      [
        'A dashboard for venues',
        'Pitches, prices, opening hours, closures, photos, bookings and revenue at a glance.',
      ],
      [
        'Players you can trust',
        'Profiles with position and level, connections, and endorsements from people who played with you.',
      ],
      ['Cash or card', 'Pay at the venue, or online through CMI, the Moroccan card gateway.'],
      [
        'Made for the touchline',
        'Works from 360 pixels wide, installs on the home screen, and forms work before JavaScript loads.',
      ],
    ],
  },
  langs: {
    title: 'Four languages, both directions',
    text: 'French, English, Arabic and Spanish. Arabic isn’t a translation pasted on top: the whole layout turns around.',
  },
  cases: {
    title: 'Who it’s for',
    items: [
      {
        who: 'Players',
        title: 'New in town, free on Thursday',
        points: [
          'See open games in your city',
          'Join with your level and position',
          'Get a reminder before kick-off',
        ],
      },
      {
        who: 'Organisers',
        title: 'Tired of chasing ten people in a chat',
        points: [
          'Share one invite link',
          'Let the waiting list fill the gaps',
          'Schedule the same game every week',
        ],
      },
      {
        who: 'Venue owners',
        title: 'Pitches empty at 6 pm, two calls at 8',
        points: [
          'Publish your hours and prices',
          'Receive bookings that can’t collide',
          'Follow bookings and revenue',
        ],
      },
    ],
  },
  tryit: {
    title: 'Play with it on your machine',
    text: 'One command starts the database, the API and the web app, with eight venues and eight games. You only need Docker.',
    cta: 'Follow the tutorial',
    after:
      'Sign in as yassine@moulballon.test (player), owner@moulballon.test (venue owner) or admin@moulballon.test. The password is demo-password.',
  },
  next: { tech: 'How it’s built', contribute: 'Take part', docs: 'Read the guides' },
  tech: {
    title: 'Small parts, hard rules',
    lead: 'One Go binary, one PostgreSQL database and one server-rendered web app. The rules that matter are enforced by the database itself.',
    facts: [
      ['{endpoints}', 'API endpoints, all in the contract'],
      ['1', 'binary for the API, worker and CLI'],
      ['0', 'double bookings possible'],
      ['4', 'languages, checked by tests'],
    ],
    flow: {
      title: 'Follow a request',
      text: 'Pick a scenario and watch which part of the system does the work.',
      nodes: {
        browser: 'HTML and forms',
        client: 'Any HTTP client',
        web: 'Renders pages, keeps the session',
        api: 'Owns data and rules',
        worker: 'Background jobs',
        db: 'Data, constraints, job queue',
        cmi: 'Card payments',
        push: 'FCM, APNs or Web Push',
        files: 'Venue photos',
      },
      flows: [
        {
          name: 'Join a game',
          steps: [
            ['browser', 'The player taps Join. It’s a plain form, so it works without JavaScript.'],
            ['web', 'SvelteKit reads the token from an httpOnly cookie and calls the API.'],
            ['api', 'The API checks the session, the level and the game’s status.'],
            ['db', 'One transaction takes the spot, or the next place on the waiting list.'],
          ],
        },
        {
          name: 'Pay for a pitch',
          steps: [
            ['api', 'The booking is created and holds the slot for 15 minutes.'],
            ['cmi', 'The player pays on CMI’s own page. No card number reaches Moul Ballon.'],
            ['api', 'CMI calls back with a signed result, and the API verifies the signature.'],
            ['db', 'The booking is confirmed. Unpaid slots are freed every minute.'],
          ],
        },
        {
          name: 'Send a reminder',
          steps: [
            ['worker', 'Every minute, the worker looks for games that start in two hours.'],
            ['db', 'It claims each one in SQL, so several workers never send it twice.'],
            ['worker', 'The notification is stored, then signed for delivery.'],
            ['push', 'Your gateway receives a webhook and talks to the phone’s push service.'],
          ],
        },
      ],
    },
    decisions: {
      title: 'Decisions, with their price',
      items: [
        [
          'PostgreSQL does the hard parts',
          'An exclusion constraint forbids overlapping bookings, even for two requests at the same instant. Distance search and job claiming are SQL too, so the API stays stateless.',
          'The project is tied to PostgreSQL 18, and its SQL is written by hand.',
        ],
        [
          'One binary, several roles',
          'A small deployment runs one container. A larger one runs the same image as an API and as a worker.',
          'Both roles are always released together.',
        ],
        [
          'The contract comes first',
          'The OpenAPI file is the reference. Tests fail when a route is missing from it, and the web app’s types are generated from it.',
          'Every change of API starts with editing YAML.',
        ],
        [
          'The web app has no privileges',
          'It’s a client of the public API, with no database access and no private endpoint. Another client can do everything it does.',
          'Each page makes one more network hop, inside the server.',
        ],
        [
          'Push through your own gateway',
          'The API signs a webhook and stops there. Vendor SDKs and their credentials stay out of it.',
          'You run a small gateway; a tested example is in the repository.',
        ],
        [
          'Cities are rows',
          'Twelve regions and about forty cities ship with the migrations. An administrator opens one with a switch, and a second country needs no new schema.',
          'Names and coordinates have to be maintained as data.',
        ],
      ],
    },
    stack: {
      title: 'The stack',
      parts: {
        api: [
          'API and worker',
          'Standard library routing, hand-written SQL and migrations embedded in the binary.',
        ],
        db: [
          'Database',
          'The only stateful service. Extensions are the ones every PostgreSQL ships with.',
        ],
        web: [
          'Web app',
          'Server-rendered, with form actions. Maps load only on the pages that show one.',
        ],
        contract: [
          'API contract',
          'One file, linted, from which the web client’s types are generated.',
        ],
        tests: ['Tests', 'Handlers run against a real database, and browsers run the whole stack.'],
        ops: [
          'Delivery',
          'Images for amd64 and arm64, a health check in each, and one Compose file.',
        ],
      },
    },
    integrations: {
      title: 'What it connects to',
      items: [
        [
          'CMI',
          'Moroccan card payments. A sandbox simulates the gateway in development and refuses to run in production.',
        ],
        [
          'Push webhook',
          'Signed JSON for each notification, ready to hand to FCM, APNs or Web Push.',
        ],
        [
          'S3-compatible storage',
          'Venue photos on disk by default, or on any S3 service when you run several servers.',
        ],
        ['SMTP', 'Password resets through any mail provider.'],
        ['OpenFreeMap', 'Free map tiles through MapLibre, replaceable with your own style URL.'],
        [
          'Your app',
          'The API is public and documented. A mobile app or a script can use it like the web app does.',
        ],
      ],
    },
    api: {
      title: 'An API you can read',
      text: 'JSON over HTTP, stable error codes, times in UTC and money in cents. Reading games and venues needs no account.',
    },
    quality: {
      title: 'What keeps it honest',
      items: [
        [
          'Passwords and sessions',
          'Argon2id hashes, 15-minute access tokens, and refresh tokens replaced on every use. A reused one signs the session out everywhere.',
        ],
        [
          'Rate limits per visitor',
          'Sign-in and sign-up are limited per address, even behind the web app.',
        ],
        [
          'Tests on the real thing',
          'API tests use PostgreSQL, not a mock, and run with Go’s race detector.',
        ],
        [
          'Browsers on every pull request',
          'Playwright signs up, books and cancels on a desktop and on a phone, against the Docker stack.',
        ],
        [
          'Readable by everyone',
          'Text contrast meets WCAG AA, pages work with a keyboard, and layouts flip for Arabic.',
        ],
        [
          'Examples that can’t rot',
          'CI runs the API client and the push gateway against the stack.',
        ],
      ],
    },
    scale: {
      title: 'Grows when you need it',
      text: 'The same images go from one small server to a cluster. Nothing has to be rewritten on the way.',
      items: [
        ['One server', 'Docker Compose, everything on a single machine.'],
        [
          'Managed services',
          'A managed database, S3 for photos, several API replicas and a separate worker.',
        ],
        [
          'Heavy traffic',
          'A read replica, a CDN and a cache, added only when measurements ask for them.',
        ],
      ],
    },
  },
  contribute: {
    title: 'Bring your own ball',
    lead: 'Fix a sentence, add a city, build a feature. The project is small enough to understand in an afternoon.',
    stepsTitle: 'Your first change',
    steps: [
      ['Get the code', 'You need Go 1.27, Node.js 24 with pnpm, and Docker for the database.'],
      ['Start the app', 'Each command in its own terminal. The web app reloads as you type.'],
      ['Run the checks', 'The same ones as CI: formatting, linters, types and tests.'],
      [
        'Open a pull request',
        'Work on a branch and use Conventional Commits. CI runs the full stack on it.',
      ],
    ],
    waysTitle: 'Ways to help',
    ways: [
      ['Write a feature', 'The third part of the tutorial adds one from the database to the page.'],
      [
        'Improve a translation',
        'Each language is one file. A test tells you if something is missing.',
      ],
      ['Report a problem', 'Say what you did, what you expected and what happened.'],
      ['Report a vulnerability', 'Privately, please. The security policy explains how.'],
    ],
  },
  docs: {
    tutorial: ['Tutorial', 'Four short parts, from first run to first pull request'],
    'tutorial-1': ['1. Kick-off', 'Run the app and look around as each kind of user'],
    'tutorial-2': ['2. Follow the ball', 'Trace a booking through the code'],
    'tutorial-3': ['3. Your first goal', 'Build a small feature end to end'],
    'tutorial-4': ['4. After the final whistle', 'Check what you learned and choose what’s next'],
    architecture: ['Architecture', 'The parts, the data and the decisions'],
    design: ['Design system', 'Logo, colours, type and accessibility rules'],
    scaling: ['Scaling and hosting', 'Three stages, where to host each part, and rough costs'],
    development: ['Development', 'Set up, test, debug and change the API'],
    configuration: ['Configuration', 'Every setting, its default and when you need it'],
    deployment: ['Deployment', 'Put it online with HTTPS, backups and updates'],
    api: ['Using the API', 'Sign in, paginate, handle errors'],
    payments: ['Payments', 'Cash, the sandbox and CMI'],
    'push-notifications': ['Push notifications', 'The webhook, its signature and retries'],
    examples: ['Examples', 'What’s in the folder and how to run it'],
    'example-api-client': ['API client', 'A script that signs up, books and gets notified'],
    'example-push-gateway': ['Push gateway', 'A small Go service that receives notifications'],
    contributing: ['Contribution guide', 'Branches, commits, reviews and tests'],
    'code-of-conduct': ['Code of conduct', 'How we treat each other'],
    security: ['Security policy', 'Report a vulnerability in private'],
    changelog: ['Changelog', 'What changed, version by version'],
  },
};
