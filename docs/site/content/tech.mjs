// The technical pages, in English only.
export default {
  next: {
    tech: 'How it’s built',
    contribute: 'Take part',
    docs: 'Read the guides',
    ai: 'Start with an AI assistant',
    tutorial: 'Follow the tutorial',
  },
  tech: {
    title: 'Small parts, hard rules',
    lead: 'One Go binary, one PostgreSQL database, one server-rendered web app and one phone app. The rules that matter are enforced by the database itself.',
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
        app: 'iPhone, iPad and Android',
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
            ['app', 'The player picks a slot in the app, which only talks to the API over HTTPS.'],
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
        [
          'One app, two versions',
          'The phone app asks what brings you, then shows games to players and bookings to pitch owners. One download, one account, one tap between the two.',
          'Every change has to be tried from both sides.',
        ],
        [
          'The admin panel is on the web only',
          'Work that touches everyone deserves a wide screen, and the phone app stays small. The API checks every change and writes down who made it.',
          'Admins away from a desk use the browser of their phone.',
        ],
        [
          'A suspension counts at once',
          'The API looks the account up on each request, so a token that is still valid opens nothing once its owner is suspended.',
          'One more short query per request.',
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
        mobile: [
          'Phone app',
          'The phone’s own controls on iPhone, iPad and Android, with the web app’s texts and types.',
        ],
        contract: [
          'API contract',
          'One file, linted, from which both clients’ types are generated.',
        ],
        tests: [
          'Tests',
          'Handlers run against a real database, browsers run the whole stack, and simulators walk through the phone app.',
        ],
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
          'The API is public and documented. The phone app uses it, and a script can too.',
        ],
      ],
    },
    app: {
      title: 'Inside the phone app',
      text: 'Screens at the top, plain rules at the bottom. A folder may only use the ones below it, and the linter refuses anything else.',
      layers: [
        ['Screens', 'One file per page, with the website’s addresses'],
        ['parts', 'Football: cards, forms, the slot picker, the owner’s day'],
        ['ui', 'Building blocks, and the brand'],
        ['state', 'Language, player, loading, booking and paying'],
        ['api', 'Typed requests, their address, the stored sign-in'],
        ['device', 'Photos, position, sharing, haptics'],
        ['domain', 'Times, slots and layout, without React'],
      ],
      items: [
        [
          'HTTPS, or nothing',
          'An app built for players refuses any other address. Only a developer’s own computer may do without.',
        ],
        [
          'The sign-in stays put',
          'The Keychain or the Android Keystore encrypts it, for this phone only. It is in no backup.',
        ],
        [
          'No endless wait',
          'A request gives up after 20 seconds and says so. Requests that need a new token share a single refresh.',
        ],
        [
          'One function for every screen',
          'The window’s width alone decides: one card per row on a phone, up to three on a tablet, and room for the notch.',
        ],
        [
          'The brand, down to the alerts',
          'Icons for light, dark and tinted home screens, and system alerts and text cursors in Moul Ballon’s colours.',
        ],
        [
          'Walked through, not only compiled',
          'Maestro joins a game, pays for a pitch and runs a venue on an Android emulator and an iPhone simulator, then opens a small phone and an iPad, both ways up.',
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
  ai: {
    title: 'Start with an AI assistant',
    lead: 'The repository tells your assistant how it works. Open it in Claude Code, Copilot, Cursor or any tool that reads AGENTS.md, and ask.',
    stepsTitle: 'From clone to pull request',
    steps: [
      [
        'Open the project',
        'Your assistant reads AGENTS.md first: the commands, the map of the code, the conventions and what it must never do. Claude Code is shown here; any other tool opens the same folder.',
        'git clone https://github.com/usmhic/moulballon.git\ncd moulballon\nclaude',
        'sh',
      ],
      [
        'Ask for a tour',
        'Read the files it names. You’ll need to judge its work later.',
        'Read AGENTS.md and docs/architecture.md. Then explain, with file names, what happens when a player joins a game that is already full.',
        'text',
      ],
      [
        'Run it together',
        'You only need Docker to see the whole app.',
        'Start the whole stack with Docker Compose, wait until it is healthy, and tell me which demo accounts I can sign in with.',
        'text',
      ],
      [
        'Make one small change',
        'Say what a user should see, and ask for a plan before the code.',
        'On the games page, show how many spots are left as text next to the bar. Add the text in French, English, Arabic and Spanish, with a test. Show me your plan first.',
        'text',
      ],
      [
        'Check, then propose',
        'The same checks run in CI. Read the whole diff yourself before you open the pull request.',
        'make format-check lint typecheck test',
        'sh',
      ],
    ],
    rulesTitle: 'Rules for the assistant, and for you',
    rulesText: 'AI-assisted changes are welcome. They’re reviewed like any other change.',
    rules: [
      ['You answer for the code', 'Don’t send a change you can’t explain.'],
      [
        'The API contract comes first',
        'A new route goes in openapi.yaml, and the web types are generated from it, never edited by hand.',
      ],
      ['Four languages, every time', 'A test fails when a text is missing in one of them.'],
      ['Tests stay', 'Never skip or weaken one to get a green check.'],
      ['Released migrations are frozen', 'Add a new numbered file instead.'],
      ['No secrets in a prompt or a commit', 'Demo accounts and fake values are enough.'],
    ],
    agents: 'Read AGENTS.md',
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
    mobile: ['Phone app', 'The iPhone and Android app: how to run it and how it is built'],
    configuration: ['Configuration', 'Every setting, its default and when you need it'],
    deployment: ['Deployment', 'Put it online with HTTPS, backups and updates'],
    administration: [
      'Running the platform',
      'The admin panel, page by page, and what each decision does',
    ],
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
