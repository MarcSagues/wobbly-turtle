#!/usr/bin/env bash
# Comprueba el .p12 sin escribir ningún dato suyo (los registros pueden ser públicos)
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT; mal=0
di() { echo "$1"; mal=1; }
echo "$CERT" | base64 --decode > "$D/c.p12" 2>/dev/null && [ -s "$D/c.p12" ] || { echo "REVISA IOS_DIST_CERTIFICATE_BASE64: no es base64."; exit 1; }
openssl pkcs12 -in "$D/c.p12" -passin env:CLAVE -clcerts -nokeys -out "$D/c.pem" 2>/dev/null \
  || openssl pkcs12 -legacy -in "$D/c.p12" -passin env:CLAVE -clcerts -nokeys -out "$D/c.pem" 2>/dev/null \
  || { echo "REVISA el certificado: la contraseña no abre el .p12, o el archivo no es un .p12."; exit 1; }
S=$(openssl x509 -in "$D/c.pem" -noout -subject -nameopt multiline 2>/dev/null) || { echo "REVISA IOS_DIST_CERTIFICATE_BASE64: el .p12 no trae certificado."; exit 1; }
grep -qE "Apple Distribution|iPhone Distribution" <<<"$S" || di "REVISA el certificado: no es de tipo Apple Distribution."
openssl x509 -in "$D/c.pem" -noout -checkend 0 >/dev/null || di "REVISA el certificado: ha caducado."
grep -E "organizationalUnitName" <<<"$S" | grep -qw -- "$EQUIPO" || di "REVISA APPLE_TEAM_ID: no coincide con el equipo del certificado."
{ openssl pkcs12 -in "$D/c.p12" -passin env:CLAVE -nocerts -nodes 2>/dev/null || openssl pkcs12 -legacy -in "$D/c.p12" -passin env:CLAVE -nocerts -nodes 2>/dev/null; } | grep -q "PRIVATE KEY" || di "REVISA el .p12: no trae la clave privada."
[ $mal = 0 ] && echo "Certificado, contraseña y Team ID correctos."
exit $mal
