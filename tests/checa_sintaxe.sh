#!/bin/sh
# Checagem rígida: compila o app como módulo (pega erros que o --check deixa passar)
cd "$(dirname "$0")/.." && node -e "new Function(require('fs').readFileSync('js/app.js','utf8').replace(/^import .*\$/mg,''))" && echo SINTAXE_OK
