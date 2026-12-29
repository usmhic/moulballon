export default {
  name: 'Moul Ballon',
  meta: {
    title: 'Le joueur qui manque, le terrain libre, la même application',
    description:
      'Les joueurs cherchent un match, les organisateurs un dixième joueur, les terrains des réservations. Moul Ballon les met sur le même terrain, dans douze villes du Maroc.',
    tagline: 'Moul ballon, c’est celui qui amène le ballon. L’application amène tout le reste.',
  },
  hero: {
    title: 'Il reste une place. La tienne.',
    lead: 'Les joueurs cherchent un match. Les organisateurs, un dixième joueur. Les terrains, des réservations. Moul Ballon les met sur le même terrain.',
    cta: 'Voir comment ça marche',
  },
  problem: {
    title: 'Trop de matchs se perdent avant le coup d’envoi.',
    text: 'Le foot amateur vit de groupes de discussion, de coups de fil et d’un cahier à l’accueil. Quelqu’un se désiste, personne ne le remplace, et le terrain libre ce soir-là ne s’affiche nulle part.',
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
  sides: {
    title: 'À chacun son côté du terrain',
    lead: 'Un seul Moul Ballon, trois entrées. Les joueurs voient les matchs, les propriétaires leurs terrains, et l’équipe voit l’ensemble.',
    items: [
      [
        'Le propriétaire de terrain',
        'Le lieu, un terrain, ses horaires : un guide montre ce qu’il reste à faire avant la première réservation.',
        [
          'Les réservations du jour, terrain par terrain',
          'Joué ou absent, noté d’un geste',
          'Le même espace sur le web et dans l’application',
        ],
      ],
      [
        'L’équipe',
        'Une administration, sur le web uniquement, pour ceux qui font tourner Moul Ballon.',
        [
          'Suspendre un terrain ou un compte, et le rétablir',
          'Suivre joueurs, matchs, réservations et argent',
          'Chaque changement laisse une trace : qui, quoi, quand',
        ],
      ],
    ],
  },
  screens: {
    title: 'Une application, tous les écrans',
    text: 'Sur iPhone, iPad et Android, de jour comme sous les projecteurs. Moul Ballon garde partout son vert et son orange.',
    points: [
      'Les matchs côte à côte sur une tablette, ou sur un téléphone tenu à l’horizontale',
      'Clair ou sombre, comme votre téléphone',
      'Votre connexion reste chiffrée sur votre téléphone',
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
  market: {
    title: 'Pourquoi maintenant',
    values: ['2030', '800', '24,9 %'],
    items: [
      'Le Maroc coorganise la Coupe du monde avec l’Espagne et le Portugal.',
      'terrains de proximité, ou presque, annoncés par le ministre chargé de la Jeunesse.',
      'des Marocains ont acheté en ligne en 2024, contre 15,1 % en 2019.',
    ],
  },
  model: {
    title: 'Comment ça peut rapporter',
    text: 'S’inscrire est gratuit pour les joueurs, et l’application ne prend rien aujourd’hui. Trois sources de revenus à tester avec les premiers terrains :',
    items: [
      [
        'Réservations en ligne',
        'De petits frais quand le terrain est payé par carte. Rien sur les espèces.',
      ],
      [
        'Abonnement des terrains',
        'Un prix mensuel pour le tableau de bord : horaires, tarifs, fermetures, réservations et revenus.',
      ],
      ['Partenaires', 'Des marques et des villes qui veulent soutenir les matchs de la semaine.'],
    ],
  },
  today: {
    title: 'L’application est prête. Il lui faut ses premiers terrains.',
    done: [
      'Ce qui marche déjà',
      [
        'Matchs, listes d’attente et groupes hebdomadaires',
        'Réservation payée en espèces ou par carte, avec CMI',
        'Un espace pour chacun : joueurs, terrains et équipe',
        'Une application pour iPhone, iPad et Android, et un site',
        'Douze villes ouvertes, en quatre langues',
      ],
    ],
    next: [
      'La suite',
      [
        'Une première ville, avec quelques terrains partenaires',
        'Des organisateurs qui amènent leur match de la semaine',
        'Des prix testés avec les terrains',
      ],
    ],
  },
  ask: {
    title: 'Un terrain, une équipe, une ville ?',
    text: 'Parlons-en. On peut te montrer l’application avec tes terrains, tes prix et tes horaires.',
  },
};
