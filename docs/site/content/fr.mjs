export default {
  name: 'Moul Ballon',
  meta: {
    title: 'Matchs de foot et réservation de terrains au Maroc',
    description:
      'Trouve un match près de chez toi, réserve un terrain à l’heure et garde ton équipe réunie. Une application libre et gratuite pour le Maroc, en français, anglais, arabe et espagnol.',
    tagline: 'Moul ballon, c’est celui qui amène le ballon. L’application amène tout le reste.',
  },
  hero: {
    title: 'Il reste une place. La tienne.',
    lead: 'Moul Ballon te trouve un match pour ce soir, réserve le terrain et réunit ton équipe à l’heure, dans douze villes du Maroc.',
    cta: 'Voir comment ça marche',
    cta2: 'L’installer chez soi',
  },
  strip: [
    'Tanger',
    'Casablanca',
    'Rabat',
    'Marrakech',
    'Agadir',
    'Fès',
    'Meknès',
    'Oujda',
    'Tétouan',
    'Kénitra',
    '5 contre 5',
    '6 contre 6',
    '7 contre 7',
    '11 contre 11',
  ],
  steps: {
    title: 'Du canapé au coup d’envoi',
    lead: 'De vrais écrans, pris dans l’application avec ses données de démonstration.',
    items: [
      [
        'Trouve un match',
        'Les matchs ouverts près de toi, par jour, format et niveau. La barre montre qui est inscrit ; le segment orange, c’est la place libre.',
      ],
      [
        'Rejoins en un geste',
        'Quand, où, combien et avec qui. Si le match est complet, prends une place sur la liste d’attente.',
      ],
      [
        'Ou réserve le terrain',
        'Vois les créneaux libres du jour, prends-en jusqu’à trois de suite, et paie sur place ou par carte.',
      ],
      [
        'Réunis l’équipe',
        'Un groupe a ses membres, son lien d’invitation et un match hebdomadaire qui se programme tout seul.',
      ],
      [
        'Garde le fil',
        'Tes matchs, tes réservations et tes contacts au même endroit, avec un rappel deux heures avant le coup d’envoi.',
      ],
    ],
  },
  play: {
    title: 'Complète l’équipe',
    text: 'Chaque match de l’application a cette barre : un segment par joueur, et l’orange pour la prochaine place libre. Touche le terrain et complète les dix.',
    left: 'Places restantes : {n}',
    full: 'Complet. On joue !',
    you: 'Toi',
    spot: 'Place',
  },
  features: {
    title: 'Tout ce qui entoure le match',
    items: [
      [
        'Les matchs, en liste ou sur une carte',
        'Filtre par ville, jour, format et niveau, ou regarde autour de toi. Organise le tien en une minute.',
      ],
      ['Des terrains à l’heure', 'Les vrais créneaux libres, sans appel, sans double réservation.'],
      [
        'Des groupes qui tournent seuls',
        'Les matchs de la semaine se créent d’eux-mêmes, et les membres confirment.',
      ],
      [
        'Un tableau de bord pour les terrains',
        'Terrains, prix, horaires, fermetures, photos, réservations et revenus en un coup d’œil.',
      ],
      [
        'Des joueurs de confiance',
        'Des profils avec poste et niveau, des contacts, et des recommandations de ceux qui ont joué avec toi.',
      ],
      [
        'Espèces ou carte',
        'Paie sur place, ou en ligne avec CMI, la passerelle de paiement marocaine.',
      ],
      [
        'Pensé pour le bord du terrain',
        'Fonctionne dès 360 pixels de large, s’ajoute à l’écran d’accueil, et les formulaires marchent avant même JavaScript.',
      ],
    ],
  },
  langs: {
    title: 'Quatre langues, dans les deux sens',
    text: 'Français, anglais, arabe et espagnol. L’arabe n’est pas une traduction posée par-dessus : toute la mise en page se retourne.',
  },
  cases: {
    title: 'Pour qui',
    items: [
      {
        who: 'Joueurs',
        title: 'Nouveau en ville, libre jeudi',
        points: [
          'Voir les matchs ouverts dans sa ville',
          'S’inscrire avec son niveau et son poste',
          'Recevoir un rappel avant le match',
        ],
      },
      {
        who: 'Organisateurs',
        title: 'Fatigué de relancer dix personnes',
        points: [
          'Partager un seul lien d’invitation',
          'Laisser la liste d’attente combler les absences',
          'Programmer le même match chaque semaine',
        ],
      },
      {
        who: 'Propriétaires de terrains',
        title: 'Terrain vide à 18 h, deux appels à 20 h',
        points: [
          'Publier ses horaires et ses prix',
          'Recevoir des réservations sans conflit',
          'Suivre réservations et revenus',
        ],
      },
    ],
  },
  tryit: {
    title: 'Essaie-la sur ta machine',
    text: 'Une commande lance la base de données, l’API et le site, avec huit complexes et huit matchs. Il suffit d’avoir Docker.',
    cta: 'Suivre le tutoriel',
    after:
      'Connecte-toi avec yassine@moulballon.test (joueur), owner@moulballon.test (propriétaire) ou admin@moulballon.test. Le mot de passe est demo-password.',
  },
  next: { tech: 'Comment c’est fait', contribute: 'Participer', docs: 'Lire les guides' },
  tech: {
    title: 'Peu de pièces, des règles solides',
    lead: 'Un binaire Go, une base PostgreSQL et un site rendu côté serveur. Les règles qui comptent sont garanties par la base elle-même.',
    facts: [
      ['{endpoints}', 'routes d’API, toutes dans le contrat'],
      ['1', 'binaire pour l’API, le worker et les commandes'],
      ['0', 'double réservation possible'],
      ['4', 'langues, vérifiées par des tests'],
    ],
    flow: {
      title: 'Suis une requête',
      text: 'Choisis un scénario et regarde quelle partie du système travaille.',
      nodes: {
        browser: 'HTML et formulaires',
        client: 'Tout client HTTP',
        web: 'Rend les pages, garde la session',
        api: 'Possède les données et les règles',
        worker: 'Tâches de fond',
        db: 'Données, contraintes, file de tâches',
        cmi: 'Paiement par carte',
        push: 'FCM, APNs ou Web Push',
        files: 'Photos des complexes',
      },
      flows: [
        {
          name: 'Rejoindre un match',
          steps: [
            [
              'browser',
              'Le joueur touche Rejoindre. C’est un simple formulaire : il marche sans JavaScript.',
            ],
            ['web', 'SvelteKit lit le jeton dans un cookie httpOnly et appelle l’API.'],
            ['api', 'L’API vérifie la session, le niveau et l’état du match.'],
            ['db', 'Une transaction prend la place, ou la suivante sur la liste d’attente.'],
          ],
        },
        {
          name: 'Payer un terrain',
          steps: [
            ['api', 'La réservation est créée et bloque le créneau 15 minutes.'],
            [
              'cmi',
              'Le joueur paie sur la page de CMI. Aucun numéro de carte ne passe par Moul Ballon.',
            ],
            ['api', 'CMI rappelle avec un résultat signé, et l’API vérifie la signature.'],
            [
              'db',
              'La réservation est confirmée. Les créneaux impayés sont libérés chaque minute.',
            ],
          ],
        },
        {
          name: 'Envoyer un rappel',
          steps: [
            [
              'worker',
              'Chaque minute, le worker cherche les matchs qui commencent dans deux heures.',
            ],
            [
              'db',
              'Il les réserve en SQL : plusieurs workers n’envoient jamais deux fois le même.',
            ],
            ['worker', 'La notification est enregistrée, puis signée pour l’envoi.'],
            ['push', 'Ta passerelle reçoit un webhook et parle au service push du téléphone.'],
          ],
        },
      ],
    },
    decisions: {
      title: 'Les choix, et leur prix',
      items: [
        [
          'PostgreSQL fait le plus dur',
          'Une contrainte d’exclusion interdit deux réservations qui se chevauchent, même au même instant. La recherche par distance et la prise des tâches sont aussi en SQL : l’API reste sans état.',
          'Le projet dépend de PostgreSQL 18, et son SQL est écrit à la main.',
        ],
        [
          'Un binaire, plusieurs rôles',
          'Un petit déploiement lance un conteneur. Un plus grand lance la même image comme API et comme worker.',
          'Les deux rôles sont toujours publiés ensemble.',
        ],
        [
          'Le contrat d’abord',
          'Le fichier OpenAPI fait référence. Les tests échouent si une route y manque, et les types du site en sont tirés.',
          'Chaque changement d’API commence par du YAML.',
        ],
        [
          'Le site n’a aucun privilège',
          'C’est un client de l’API publique, sans accès à la base ni route privée. Un autre client peut faire tout ce qu’il fait.',
          'Chaque page fait un appel réseau de plus, à l’intérieur du serveur.',
        ],
        [
          'Le push par ta passerelle',
          'L’API signe un webhook et s’arrête là. Les SDK des fournisseurs et leurs identifiants restent dehors.',
          'Tu fais tourner une petite passerelle ; un exemple testé est dans le dépôt.',
        ],
        [
          'Les villes sont des lignes',
          'Douze régions et une quarantaine de villes sont livrées avec les migrations. Un administrateur ouvre une ville d’un clic, et un deuxième pays ne demande pas de nouveau schéma.',
          'Les noms et coordonnées sont des données à tenir à jour.',
        ],
      ],
    },
    stack: {
      title: 'Les technologies',
      parts: {
        api: [
          'API et worker',
          'Routage de la bibliothèque standard, SQL écrit à la main, migrations embarquées dans le binaire.',
        ],
        db: [
          'Base de données',
          'Le seul service avec un état. Les extensions sont celles livrées avec tout PostgreSQL.',
        ],
        web: [
          'Site web',
          'Rendu côté serveur, avec des actions de formulaire. Les cartes ne se chargent que là où il y en a une.',
        ],
        contract: [
          'Contrat d’API',
          'Un seul fichier, vérifié, dont sont tirés les types du client web.',
        ],
        tests: [
          'Tests',
          'L’API est testée sur une vraie base, et des navigateurs parcourent toute la pile.',
        ],
        ops: [
          'Livraison',
          'Des images amd64 et arm64, un contrôle de santé dans chacune, et un seul fichier Compose.',
        ],
      },
    },
    integrations: {
      title: 'À quoi elle se connecte',
      items: [
        [
          'CMI',
          'Le paiement par carte au Maroc. Un bac à sable simule la passerelle en développement et refuse de tourner en production.',
        ],
        ['Webhook push', 'Un JSON signé par notification, prêt pour FCM, APNs ou Web Push.'],
        [
          'Stockage compatible S3',
          'Les photos sur disque par défaut, ou sur tout service S3 quand il y a plusieurs serveurs.',
        ],
        ['SMTP', 'La réinitialisation des mots de passe, par n’importe quel fournisseur d’e-mail.'],
        [
          'OpenFreeMap',
          'Des cartes libres avec MapLibre, remplaçables par ta propre URL de style.',
        ],
        [
          'Ton application',
          'L’API est publique et documentée. Une appli mobile ou un script peut s’en servir comme le site.',
        ],
      ],
    },
    api: {
      title: 'Une API qui se lit',
      text: 'Du JSON sur HTTP, des codes d’erreur stables, des heures en UTC et des montants en centimes. Lire les matchs et les terrains ne demande pas de compte.',
    },
    quality: {
      title: 'Ce qui garantit la qualité',
      items: [
        [
          'Mots de passe et sessions',
          'Empreintes Argon2id, jetons d’accès de 15 minutes, jetons de renouvellement remplacés à chaque usage. Un jeton réutilisé ferme la session partout.',
        ],
        [
          'Des limites par visiteur',
          'La connexion et l’inscription sont limitées par adresse, même derrière le site.',
        ],
        [
          'Des tests sur du réel',
          'Les tests de l’API utilisent PostgreSQL, pas une imitation, avec le détecteur de concurrence de Go.',
        ],
        [
          'Des navigateurs à chaque pull request',
          'Playwright s’inscrit, réserve et annule, sur ordinateur et sur téléphone, contre la pile Docker.',
        ],
        [
          'Lisible par tous',
          'Les contrastes respectent WCAG AA, tout s’utilise au clavier, et la page se retourne en arabe.',
        ],
        [
          'Des exemples toujours justes',
          'La CI lance le client d’API et la passerelle push contre la pile.',
        ],
      ],
    },
    scale: {
      title: 'Grandit quand il le faut',
      text: 'Les mêmes images vont du petit serveur au cluster. Rien n’est à réécrire en chemin.',
      items: [
        ['Un serveur', 'Docker Compose, tout sur une seule machine.'],
        [
          'Des services gérés',
          'Une base gérée, S3 pour les photos, plusieurs API et un worker à part.',
        ],
        [
          'Un fort trafic',
          'Une réplique de lecture, un CDN et un cache, seulement si les mesures le demandent.',
        ],
      ],
    },
  },
  contribute: {
    title: 'Amène ton ballon',
    lead: 'Corrige une phrase, ajoute une ville, construis une fonctionnalité. Le projet se comprend en un après-midi.',
    stepsTitle: 'Ton premier changement',
    steps: [
      [
        'Récupère le code',
        'Il te faut Go 1.27, Node.js 24 avec pnpm, et Docker pour la base de données.',
      ],
      [
        'Lance l’application',
        'Chaque commande dans son terminal. Le site se recharge pendant que tu écris.',
      ],
      ['Lance les vérifications', 'Les mêmes que la CI : mise en forme, linters, types et tests.'],
      [
        'Ouvre une pull request',
        'Travaille sur une branche, avec des Conventional Commits. La CI y lance toute la pile.',
      ],
    ],
    waysTitle: 'Comment aider',
    ways: [
      [
        'Écrire une fonctionnalité',
        'La troisième partie du tutoriel en ajoute une, de la base à la page.',
      ],
      ['Améliorer une traduction', 'Chaque langue est un fichier. Un test signale ce qui manque.'],
      ['Signaler un problème', 'Dis ce que tu as fait, ce que tu attendais et ce qui s’est passé.'],
      [
        'Signaler une faille',
        'En privé, s’il te plaît. La politique de sécurité explique comment.',
      ],
    ],
  },
  docs: {
    tutorial: [
      'Tutoriel',
      'Quatre parties courtes, du premier lancement à la première pull request',
    ],
    'tutorial-1': ['1. Coup d’envoi', 'Lancer l’application et la découvrir dans chaque rôle'],
    'tutorial-2': ['2. Suivre le ballon', 'Suivre une réservation à travers le code'],
    'tutorial-3': ['3. Premier but', 'Construire une petite fonctionnalité de bout en bout'],
    'tutorial-4': ['4. Après le match', 'Vérifier ce qu’on a appris et choisir la suite'],
    architecture: ['Architecture', 'Les parties, les données et les choix'],
    design: ['Système de design', 'Logo, couleurs, typographie et accessibilité'],
    scaling: ['Montée en charge', 'Trois étapes, où héberger chaque partie, et les coûts'],
    development: ['Développement', 'Installer, tester, déboguer et modifier l’API'],
    configuration: ['Configuration', 'Chaque réglage, sa valeur par défaut et son usage'],
    deployment: ['Déploiement', 'Mettre en ligne avec HTTPS, sauvegardes et mises à jour'],
    api: ['Utiliser l’API', 'Se connecter, paginer, gérer les erreurs'],
    payments: ['Paiements', 'Espèces, bac à sable et CMI'],
    'push-notifications': [
      'Notifications push',
      'Le webhook, sa signature et les nouvelles tentatives',
    ],
    examples: ['Exemples', 'Ce que contient le dossier et comment le lancer'],
    'example-api-client': [
      'Client d’API',
      'Un script qui s’inscrit, réserve et reçoit une notification',
    ],
    'example-push-gateway': ['Passerelle push', 'Un petit service Go qui reçoit les notifications'],
    contributing: ['Guide de contribution', 'Branches, commits, relectures et tests'],
    'code-of-conduct': ['Code de conduite', 'Comment on se traite les uns les autres'],
    security: ['Politique de sécurité', 'Signaler une faille en privé'],
    changelog: ['Journal des versions', 'Ce qui a changé, version après version'],
  },
};
