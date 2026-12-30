// Prepara la firma en Apple: Bundle ID y perfil de App Store, usando la clave de App Store Connect.
// Solo crea lo que falta: nunca revoca certificados ni borra perfiles.
import crypto from 'node:crypto';
import fs from 'node:fs';

const cfg = JSON.parse(fs.readFileSync('app.config.json', 'utf8'));
const [kid, iss, k64] = ['APPSTORE_API_KEY_ID', 'APPSTORE_API_ISSUER_ID', 'APPSTORE_API_KEY_BASE64'].map(n => (process.env[n] ?? '').trim());
for (const [n, v] of Object.entries({ APPSTORE_API_KEY_ID: kid, APPSTORE_API_ISSUER_ID: iss, APPSTORE_API_KEY_BASE64: k64 })) {
  if (!v) { console.error('Falta el secreto ' + n); process.exit(1); }
}
// Avisos de formato: nunca escriben el valor de un secreto, porque los registros pueden ser públicos
if (!/^[A-Z0-9]{10}$/.test(kid)) console.error('REVISA APPSTORE_API_KEY_ID: deben ser 10 letras mayúsculas y números.');
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(iss)) console.error('REVISA APPSTORE_API_ISSUER_ID: debe tener la forma xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.');
try {
  const k = crypto.createPrivateKey(Buffer.from(k64, 'base64').toString('utf8'));
  if (k.asymmetricKeyDetails?.namedCurve !== 'prime256v1') throw 0;
} catch { console.error('REVISA APPSTORE_API_KEY_BASE64: no es un archivo .p8 en base64.'); process.exit(1); }
const b64 = v => Buffer.from(JSON.stringify(v)).toString('base64url');
function token() {
  const t = Math.floor(Date.now() / 1000);
  const c = b64({ alg: 'ES256', kid, typ: 'JWT' }) + '.' + b64({ iss, iat: t, exp: t + 900, aud: 'appstoreconnect-v1' });
  return c + '.' + crypto.sign('sha256', Buffer.from(c), { key: Buffer.from(k64, 'base64').toString('utf8'), dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, {
    method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  if (r.ok) return j;
  const d = (j.errors ?? []).map(e => e.title + ': ' + e.detail).join(' | ');
  if (r.status === 401) throw new Error('Apple no reconoce la clave (401). El .p8, el ID de clave y el Issuer ID no son del mismo juego, la clave está revocada, o el .p8 no es de la API de App Store Connect.');
  throw new Error(`Apple ${r.status} ${method} ${path.split('?')[0]}: ${d}` + (r.status === 403
    ? '\nLa clave no puede gestionar certificados y perfiles. Usa una clave con rol Admin, o crea el perfil a mano y guárdalo en IOS_PROVISIONING_PROFILE_BASE64.' : ''));
}

async function bundle() {
  const { data } = await api('GET', '/v1/bundleIds?filter[identifier]=' + cfg.appId + '&limit=200');
  const b = data.find(x => x.attributes.identifier === cfg.appId);
  if (b) return b;
  console.log('Registro el Bundle ID', cfg.appId);
  return (await api('POST', '/v1/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: cfg.appId, name: 'Wobbly Turtle', platform: 'IOS' } } })).data;
}
const huella = c => crypto.createHash('sha1').update(c).digest('hex').toUpperCase();

async function perfil(huellas) {
  const b = await bundle();
  const { data: certs } = await api('GET', '/v1/certificates?limit=200');
  const cert = certs.find(c => c.attributes.certificateContent && huellas.includes(huella(Buffer.from(c.attributes.certificateContent, 'base64'))));
  if (!cert) throw new Error('El certificado .p12 no está en esta cuenta de Apple o ha caducado.');
  const { data: ps } = await api('GET', '/v1/profiles?filter[profileType]=IOS_APP_STORE&include=bundleId,certificates&limit=200');
  const hay = ps.find(p => p.attributes.profileState === 'ACTIVE' && new Date(p.attributes.expirationDate) > new Date()
    && p.relationships.bundleId.data?.id === b.id && p.relationships.certificates.data?.some(c => c.id === cert.id));
  const p = hay ?? (await api('POST', '/v1/profiles', { data: {
    type: 'profiles', attributes: { name: 'Wobbly Turtle App Store ' + new Date().toISOString().slice(0, 10) + '-' + Date.now() % 1e5, profileType: 'IOS_APP_STORE' },
    relationships: { bundleId: { data: { type: 'bundleIds', id: b.id } }, certificates: { data: [{ type: 'certificates', id: cert.id }] } },
  } })).data;
  return { nombre: p.attributes.name, contenido: Buffer.from(p.attributes.profileContent, 'base64') };
}

const [orden, destino, ...huellas] = process.argv.slice(2);
try {
  if (orden === 'preparar') {
    await bundle();
    const { data } = await api('GET', '/v1/apps?filter[bundleId]=' + cfg.appId);
    console.log(data.length ? 'La app ya existe en App Store Connect: ' + data[0].attributes.name
      : 'Bundle ID listo. Ahora crea la app en App Store Connect eligiendo ' + cfg.appId);
  } else if (orden === 'perfil') {
    const p = await perfil(huellas);
    fs.writeFileSync(destino, p.contenido, { mode: 0o600 });
    fs.appendFileSync(process.env.GITHUB_ENV, 'IOS_PROFILE_NAME=' + p.nombre + '\n');
    console.log('Perfil:', p.nombre);
  } else throw new Error('Uso: apple.mjs preparar | perfil <destino> <huella sha1...>');
} catch (e) { console.error(e.message); process.exit(1); }
