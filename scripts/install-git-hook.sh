#!/usr/bin/env bash
# Instala um hook pre-commit no Git local para incrementar a build no version.json automaticamente

HOOK_PATH=".git/hooks/pre-commit"

if [ ! -d ".git" ]; then
  echo "Erro: execute este script na raiz do repositório Git (onde fica a pasta .git)."
  exit 1
fi

cat << 'EOF' > "$HOOK_PATH"
#!/usr/bin/env bash
# Incrementa automaticamente o número da build e registra o hash curto no version.json

CURRENT_VERSION=$(grep -o '"version": *"[^"]*"' version.json 2>/dev/null | cut -d'"' -f4)
[ -z "$CURRENT_VERSION" ] && CURRENT_VERSION="0.4.0"

CURRENT_BUILD=$(grep -o '"build": *"[^"]*"' version.json 2>/dev/null | cut -d'"' -f4)
if [[ "$CURRENT_BUILD" =~ ^[0-9]+$ ]]; then
  NEXT_BUILD=$((CURRENT_BUILD + 1))
else
  NEXT_BUILD=1
fi

SHORT_HASH=$(git rev-parse --short HEAD 2>/dev/null || echo "init")
ISO_NOW=$(date -Iseconds)

cat << JSON > version.json
{
  "version": "$CURRENT_VERSION",
  "build": "$NEXT_BUILD",
  "commit": "$SHORT_HASH",
  "updatedAt": "$ISO_NOW"
}
JSON

git add version.json
EOF

chmod +x "$HOOK_PATH"
echo "Hook automático instalado com sucesso em $HOOK_PATH!"
echo "A partir de agora, todo 'git commit' incrementará a build (#1, #2, #3...) automaticamente."
