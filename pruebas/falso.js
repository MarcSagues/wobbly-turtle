// Móvil de mentira para probar src/nativo.js en un navegador normal
const F = (window.FALSO ??= { reg: [], ad: 'si', compra: 'si', premium: false, restaura: false, pref: {}, avisos: [] });
const ap = (n, x) => { F.reg.push(n); return Promise.resolve(x); };
const oyentes = {};
const oye = (n, f) => { (oyentes[n] ??= new Set()).add(f); return Promise.resolve({ remove: () => oyentes[n].delete(f) }); };
const lanza = (n, x) => [...(oyentes[n] ?? [])].forEach(f => f(x));
F.estado = a => lanza('appStateChange', { isActive: a });
export const Capacitor = { isNativePlatform: () => true };
export const App = { addListener: oye };
export const StatusBar = { hide: () => ap('barra') };
export const SplashScreen = { hide: () => ap('splash') };
export const Directory = { Cache: 'c' };
export const Filesystem = { writeFile: o => { F.img = o.data.length; return ap('fichero', { uri: 'file:///x.png' }); } };
export const Share = { share: o => { F.compartido = o; return ap('comparte'); } };
export const ImpactStyle = { Light: 'l', Medium: 'm' };
export const NotificationType = { Success: 's', Error: 'e' };
export const Haptics = { impact: () => ap('vibra'), notification: () => ap('vibra'), selectionChanged: () => ap('vibra') };
export const Preferences = { get: async ({ key }) => ({ value: F.pref[key] ?? null }), set: async ({ key, value }) => { F.pref[key] = value; } };
export const LocalNotifications = {
  checkPermissions: async () => ({ display: 'granted' }), requestPermissions: () => ap('pideAvisos', { display: 'granted' }),
  cancel: async () => { F.avisos = []; }, schedule: async o => { F.avisos = o.notifications; },
};
export const MaxAdContentRating = { General: 'G' };
export const RewardAdPluginEvents = { Rewarded: 'r', Dismissed: 'd', FailedToShow: 'f' };
export const AdMob = {
  requestConsentInfo: () => ap('consentimiento', { status: 'REQUIRED', isConsentFormAvailable: true, canRequestAds: false }),
  showConsentForm: () => ap('formulario', { status: 'OBTAINED', canRequestAds: true, privacyOptionsRequirementStatus: 'REQUIRED' }),
  showPrivacyOptionsForm: () => ap('privacidad'),
  trackingAuthorizationStatus: async () => ({ status: 'notDetermined' }), requestTrackingAuthorization: () => ap('att'), initialize: () => ap('admob'),
  prepareRewardVideoAd: () => (F.ad === 'sin' ? Promise.reject(new Error('no fill')) : ap('carga')),
  addListener: oye,
  showRewardVideoAd: () => new Promise(ok => setTimeout(() => { if (F.ad === 'si') { lanza('r'); ok({}); } lanza('d'); }, 50)),
};
export const PURCHASE_TYPE = { INAPP: 'inapp' };
const tx = () => ({ productIdentifier: 'com.marcsagues.wobblyturtle.premium' });
export const NativePurchases = {
  getProduct: async () => ({ product: { priceString: '4,49 €' } }),
  getPurchases: async () => ({ purchases: F.premium ? [tx()] : [] }),
  purchaseProduct: async () => { if (F.compra !== 'si') throw new Error(F.compra); F.premium = true; return tx(); },
  restorePurchases: async () => { if (F.restaura) F.premium = true; },
};
