#!/bin/bash
# Uso: bash tests/versao.sh 0.13.4 — atualiza a versão no service worker e nos links de CSS/JS (evita cache velho).
set -e; V="$1"; cd "$(dirname "$0")/.."
sed -i -E "s/aprumo-v[0-9.]+/aprumo-v$V/" sw.js
sed -i -E "s#(css/app\.css|js/app\.js)\?v=[0-9.]+#\1?v=$V#g" index.html sw.js
grep -o "aprumo-v[0-9.]*" sw.js; grep -o "app\.\(css\|js\)?v=[0-9.]*" index.html
