#!/usr/bin/env bash
# Instala um hook pre-commit no Git local para incrementar a build no version.json e js/version-data.js

HOOK_PATH=".git/hooks/pre-commit"

if [ ! -d ".git" ]; then
  echo "Erro: execute este script na raiz do repositório Git (onde fica a pasta .git)."
  exit 1
fi

cat << 'EOF' > "$HOOK_PATH"
#!/usr/bin/env bash
CURRENT_VERSION=$(grep -o '"version": *"[^"]*"' version.json 2>/dev/null | cut -d'"' -f4)
[ -z "$CURRENT_VERSION" ] && CURRENT_VERSION="0.3.2"

CURRENT_BUILD=$(grep -o '"build": *"[^"]*"' version.json 2>/dev/null | cut -d'"' -f4)
if [[ "$CURRENT_BUILD" =~ ^[0-9]+$ ]]; then
  NEXT_BUILD=$((CURRENT_BUILD + 1))
else
  NEXT_BUILD=1
fi

SHORT_HASH=$(git rev-parse --short HEAD 2>/dev/null || echo "local")
ISO_NOW=$(date -Iseconds)

cat << JSON > version.json
{
  "version": "$CURRENT_VERSION",
  "build": "$NEXT_BUILD",
  "commit": "$SHORT_HASH",
  "updatedAt": "$ISO_NOW"
}
JSON

cat << JS > js/version-data.js
window.APP_VERSION_INFO = {
  version: "$CURRENT_VERSION",
  build: "$NEXT_BUILD",
  commit: "$SHORT_HASH",
  updatedAt: "$ISO_NOW"
};
JS

git add version.json js/version-data.js
EOF

chmod +x "$HOOK_PATH"
echo "Hook automático instalado com sucesso em $HOOK_PATH!"
