#!/usr/bin/env bash
set -e
HOOK_PATH=".git/hooks/pre-commit"
if [ ! -d ".git" ]; then
  echo "Repositório git não encontrado. Rode 'git init' primeiro."
  exit 1
fi
cat << 'EOF' > "$HOOK_PATH"
#!/usr/bin/env bash
if [ -f "version.json" ]; then
  node -e '
    const fs = require("fs");
    const v = JSON.parse(fs.readFileSync("version.json", "utf8"));
    v.build = String((parseInt(v.build || "0", 10) || 0) + 1);
    v.updatedAt = new Date().toISOString();
    fs.writeFileSync("version.json", JSON.stringify(v, null, 2) + "\n");
  ' 2>/dev/null || true
  git add version.json
fi
EOF
chmod +x "$HOOK_PATH"
echo "Git pre-commit hook instalado com sucesso."
