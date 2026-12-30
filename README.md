# Wobbly Turtle (iOS)

El juego web (`www-src`) metido en una app de iPhone con Capacitor 8.

## En local
    npm ci
    npm test        # juego con un iPhone simulado: anuncios, compra, avisos y copia (necesita Python con Playwright y Chrome)
    npm run sync    # construye www y lo copia a ios/

## Subir a TestFlight, sin Mac
Todo se lanza en GitHub: **Actions > iOS > Run workflow**.

1. `compilar`: comprueba que compila. No necesita secretos.
2. Secretos (Settings > Secrets and variables > Actions), los mismos que en Piqo:
   `IOS_DIST_CERTIFICATE_BASE64`, `IOS_DIST_CERTIFICATE_PASSWORD`, `APPLE_TEAM_ID`,
   `APPSTORE_API_KEY_ID`, `APPSTORE_API_ISSUER_ID`, `APPSTORE_API_KEY_BASE64`.
   GitHub no deja ver los valores ya guardados: hay que sacarlos de los originales.
   El perfil de Piqo NO sirve aquí; este proyecto crea el suyo solo.
3. `preparar`: registra `com.marcsagues.wobblyturtle` en Apple.
4. App Store Connect > Apps > + > Nueva app: iOS, nombre "Wobbly Turtle", ese Bundle ID.
5. `testflight`: firma y sube. Aparece en TestFlight cuando Apple la procesa.

## Antes de la App Store
- Mensaje de consentimiento (RGPD) para Wobbly Turtle en AdMob > Privacidad y mensajes; sin él no salen anuncios reales en Europa.
- Lanzar `testflight` con **anuncios: reales** solo para la versión que se envía a revisión; las demás, con los de prueba.
- Crear en App Store Connect la compra no consumible `com.marcsagues.wobblyturtle.premium`.
- Política de privacidad con su enlace (`politicaPrivacidad`).
- Completar `SKAdNetworkItems` en Info.plist con la lista de AdMob.

## Dónde está cada cosa
- `www-src/`: el juego. `src/nativo.js`: anuncios, compras, avisos, vibración, copia de la partida.
- `recursos/textos.txt`: textos en 12 idiomas; `cd recursos && python3 hace_textos.py` genera `textos.js`, que se copia a `www-src/`.
- `scripts/apple.mjs`: Bundle ID y perfil. `.github/workflows/ios.yml`: compilación y subida.
