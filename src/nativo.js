// Puente entre el juego (www-src) y el móvil. El juego solo conoce window.APP; en la web no existe y se simula.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';
import { AdMob, MaxAdContentRating, RewardAdPluginEvents } from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';

const C = __CONFIG__;
const callado = p => Promise.resolve(p).catch(() => undefined);
const limite = (p, ms, x) => Promise.race([p, new Promise(ok => setTimeout(() => ok(x), ms))]);

// ---------- partida guardada: iOS puede vaciar el localStorage, así que hay copia en Preferences
const COPIA = 'partida';
const claves = () => Object.keys(localStorage).filter(k => k.startsWith('isla.') && !k.startsWith('isla.postal'));
let tG = 0;
async function copia() {
  clearTimeout(tG);
  tG = 0;
  const d = {};
  for (const k of claves()) d[k] = localStorage.getItem(k);
  if (d['isla.meta']) await callado(Preferences.set({ key: COPIA, value: JSON.stringify(d) }));
}
async function recupera() {
  if (localStorage.getItem('isla.meta')) return;
  const { value } = (await callado(Preferences.get({ key: COPIA }))) ?? {};
  if (!value) return;
  try {
    for (const [k, v] of Object.entries(JSON.parse(value))) localStorage.setItem(k, v);
  } catch { /* copia dañada: se empieza de cero */ }
}

// ---------- anuncios con premio
let adListo = false, adCarga = null, adInicio = null, privacidad = false;
const cargaAd = () => (adCarga ??= AdMob.prepareRewardVideoAd({ adId: C.admobRecompensa })
  .then(() => { adListo = true; })
  .catch(() => { adListo = false; })
  .finally(() => { adCarga = null; }));
// consentimiento (obligatorio en Europa), permiso de seguimiento de Apple y arranque, en ese orden
const iniciaAds = () => (adInicio ??= (async () => {
  // con anuncios de prueba se puede seguir aunque el mensaje de consentimiento aún no esté creado en AdMob
  let info = await AdMob.requestConsentInfo().catch(e => { if (C.prueba) return { canRequestAds: true }; throw e; });
  if (info.status === 'REQUIRED' && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
  privacidad = info.privacyOptionsRequirementStatus === 'REQUIRED';
  if (privacidad) APP.privacidad = () => callado(AdMob.showPrivacyOptionsForm());
  if (!info.canRequestAds) { adInicio = null; return false; }
  const { status } = await AdMob.trackingAuthorizationStatus();
  if (status === 'notDetermined') await callado(AdMob.requestTrackingAuthorization());
  await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.General });
  return true;
})().catch(() => { adInicio = null; return false; }));

async function anuncio() {
  if (!(await iniciaAds())) return 'sin';
  if (!adListo) await limite(cargaAd(), 9000);
  if (!adListo) return 'sin';
  adListo = false;
  let ganado = false, fin;
  const cerrado = new Promise(ok => { fin = ok; });
  const oye = await Promise.all([
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => { ganado = true; }),
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => setTimeout(() => fin(ganado ? 'si' : 'no'), 250)),
    AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => fin('sin')),
  ]);
  AdMob.showRewardVideoAd().then(() => { ganado = true; }).catch(() => fin('sin'));
  const x = await cerrado;
  oye.forEach(o => callado(o.remove()));
  callado(cargaAd());
  return x;
}

// ---------- Premium: compra única
const suya = t => t.productIdentifier === C.productoPremium && !t.revocationDate;
const tienePremium = async () => (await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP })).purchases.some(suya);
async function compra() {
  try {
    const t = await NativePurchases.purchaseProduct({ productIdentifier: C.productoPremium, productType: PURCHASE_TYPE.INAPP });
    return t && suya(t) ? 'si' : 'no';
  } catch (e) {
    if (await tienePremium().catch(() => false)) return 'si';
    return /cancel/i.test(String(e?.message ?? e)) ? 'cancelado' : 'error';
  }
}
async function restaura() {
  await NativePurchases.restorePurchases();
  return (await tienePremium()) ? 'si' : 'no';
}

// ---------- vibración: poca y solo en lo que se nota
const VIB = {
  cae: () => Haptics.impact({ style: ImpactStyle.Light }),
  chof: () => Haptics.impact({ style: ImpactStyle.Medium }),
  globo: () => Haptics.notification({ type: NotificationType.Success }),
  puerto: () => Haptics.notification({ type: NotificationType.Success }),
  compra: () => Haptics.notification({ type: NotificationType.Success }),
  vuelca: () => Haptics.notification({ type: NotificationType.Error }),
  toca: () => Haptics.selectionChanged(),
};
let ultV = 0;
const vibra = k => {
  const t = performance.now();
  if (!VIB[k] || t - ultV < 60) return;
  ultV = t;
  callado(VIB[k]());
};

// ---------- avisos: cofre listo y racha en peligro. Se programan al salir y se quitan al volver
const TR = s => window.IDIOMA.TR(s);
async function programa() {
  const p = await callado(LocalNotifications.checkPermissions());
  if (p?.display !== 'granted' || !window.isla) return;
  await quita();
  const a = window.isla.avisos(), l = [], ya = Date.now();
  if (a.cofre > ya + 6e4) l.push({ id: 1, title: TR('Tu cofre está listo'), body: TR('Ábrelo gratis. Puede salir un color raro.'), schedule: { at: new Date(a.cofre) } });
  if (a.racha > 0) {
    const h = new Date();
    h.setHours(20, 0, 0, 0);
    if (h.getTime() > ya + 6e5) l.push({ id: 2, title: TR('No pierdas tu racha'), body: TR('El reto de hoy te espera.'), schedule: { at: h } });
  }
  if (l.length) await callado(LocalNotifications.schedule({ notifications: l }));
}
const quita = () => callado(LocalNotifications.cancel({ notifications: [{ id: 1 }, { id: 2 }] }));

// ---------- compartir la imagen del reto con la hoja de iOS
async function comparte(blob, text) {
  try {
    const data = await new Promise((ok, mal) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).split(',')[1]);
      r.onerror = mal;
      r.readAsDataURL(blob);
    });
    const { uri } = await Filesystem.writeFile({ path: 'wobbly-turtle.png', data, directory: Directory.Cache });
    await Share.share({ text, files: [uri] });
  } catch { /* cancelado */ }
}

const APP = {
  precio: '',
  anuncio, compra, restaura, vibra, comparte,
  privacidad: null,
  guarda: () => { if (!tG) tG = setTimeout(copia, 1200); },
  // se pide el permiso al abrir el primer cofre, que es cuando se entiende para qué sirve
  pideAvisos: () => callado(LocalNotifications.requestPermissions()),
  // los anuncios se preparan al acabar la primera partida: nada de permisos nada más abrir la app
  preparaAnuncios: () => { if (!JSON.parse(localStorage.getItem('isla.meta') || '{}').pro) iniciaAds().then(ok => ok && !adListo && cargaAd()); },
};

const script = src => new Promise((ok, mal) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = ok;
  s.onerror = mal;
  document.body.appendChild(s);
});

(async () => {
  if (Capacitor.isNativePlatform()) {
    window.APP = APP;
    callado(StatusBar.hide());
    await limite(recupera(), 1500);
    App.addListener('appStateChange', ({ isActive }) => { if (isActive) quita(); else { copia(); programa(); } });
  }
  callado(SplashScreen.hide());
  for (const s of __SCRIPTS__) await script(s);
  if (!window.APP) return;
  quita();
  callado(NativePurchases.getProduct({ productIdentifier: C.productoPremium, productType: PURCHASE_TYPE.INAPP })
    .then(({ product }) => { APP.precio = product.priceString; }));
  // Apple es quien manda sobre si es Premium; si no contesta, se deja como estaba
  callado(tienePremium().then(v => window.isla.ponPro(v)));
})();
