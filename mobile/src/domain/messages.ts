import type { Locale } from '#lib/i18n/translate.js';

/** What only the app says. Everything else comes from the web app's texts (web/src/lib/i18n). */
const fr = {
  account: 'Mon compte',
  ownerSite: 'Gérer mes complexes sur le site',
  locationDenied:
    'Moul Ballon n’a pas accès à ta position. Tu peux l’autoriser dans les réglages du téléphone.',
  locationFailed: 'Ta position est introuvable pour le moment.',
  openSettings: 'Ouvrir les réglages',
  useMyPosition: 'Utiliser ma position',
  positionSet: 'Position enregistrée. L’itinéraire mènera ici.',
  cityCentre: 'Sans ta position, l’itinéraire mène au centre-ville.',
  yourGames: 'Tes prochains matchs',
  loading: 'Chargement',
  signInGroups: 'Connecte-toi pour retrouver tes équipes.',
  signInMe: 'Tes matchs, tes réservations et tes équipes, au même endroit.',
  leaveConfirm: 'Quitter ce match ? Ta place ira au prochain joueur.',
  inviteNobody: 'Toutes tes connexions sont déjà dans ce match.',
  choose: 'Choisir',
};

export type AppMessages = typeof fr;

const en: AppMessages = {
  account: 'My account',
  ownerSite: 'Manage my venues on the website',
  locationDenied: 'Moul Ballon cannot see where you are. You can allow it in the phone’s settings.',
  locationFailed: 'Your position could not be found right now.',
  openSettings: 'Open settings',
  useMyPosition: 'Use my position',
  positionSet: 'Position saved. Directions will lead here.',
  cityCentre: 'Without your position, directions lead to the city centre.',
  yourGames: 'Your next games',
  loading: 'Loading',
  signInGroups: 'Sign in to find your teams.',
  signInMe: 'Your games, bookings and teams in one place.',
  leaveConfirm: 'Leave this game? Your spot goes to the next player.',
  inviteNobody: 'All your connections are already in this game.',
  choose: 'Choose',
};

const es: AppMessages = {
  account: 'Mi cuenta',
  ownerSite: 'Gestionar mis complejos en la web',
  locationDenied:
    'Moul Ballon no puede ver dónde estás. Puedes permitirlo en los ajustes del teléfono.',
  locationFailed: 'Ahora mismo no se puede encontrar tu posición.',
  openSettings: 'Abrir ajustes',
  useMyPosition: 'Usar mi posición',
  positionSet: 'Posición guardada. Las indicaciones llevarán aquí.',
  cityCentre: 'Sin tu posición, las indicaciones llevan al centro de la ciudad.',
  yourGames: 'Tus próximos partidos',
  loading: 'Cargando',
  signInGroups: 'Inicia sesión para ver tus equipos.',
  signInMe: 'Tus partidos, reservas y equipos en un solo lugar.',
  leaveConfirm: '¿Salir de este partido? Tu plaza será para el siguiente jugador.',
  inviteNobody: 'Todos tus contactos ya están en este partido.',
  choose: 'Elegir',
};

const ar: AppMessages = {
  account: 'حسابي',
  ownerSite: 'إدارة ملاعبي على الموقع',
  locationDenied: 'لا يستطيع مول البالون معرفة موقعك. يمكنك السماح بذلك في إعدادات الهاتف.',
  locationFailed: 'تعذّر تحديد موقعك الآن.',
  openSettings: 'فتح الإعدادات',
  useMyPosition: 'استعمال موقعي',
  positionSet: 'تم حفظ الموقع. ستقود الاتجاهات إلى هنا.',
  cityCentre: 'بدون موقعك، تقود الاتجاهات إلى وسط المدينة.',
  yourGames: 'مبارياتك القادمة',
  loading: 'جارٍ التحميل',
  signInGroups: 'سجّل الدخول لتجد فرقك.',
  signInMe: 'مبارياتك وحجوزاتك وفرقك في مكان واحد.',
  leaveConfirm: 'هل تريد مغادرة هذه المباراة؟ سيأخذ مكانك اللاعب التالي.',
  inviteNobody: 'كل جهات تواصلك مشاركة في هذه المباراة بالفعل.',
  choose: 'اختر',
};

export const appMessages: Record<Locale, AppMessages> = { fr, en, es, ar };
