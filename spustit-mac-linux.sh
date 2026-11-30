#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo ""
echo "===================================================="
echo "   ReaPorta — Automatická příprava a spuštění (PC)  "
echo "===================================================="
echo ""

# 1. Kontrola Node.js, pnpm a Dockeru
if ! command -v node >/dev/null 2>&1; then
  echo "Chyba: Node.js 22 LTS není nainstalován (https://nodejs.org/)."
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "[1/6] Aktivuji správce balíčků pnpm..."
  corepack enable && corepack prepare pnpm@latest --activate || npm install -g pnpm
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Chyba: Docker není nainstalován (https://www.docker.com/products/docker-desktop/)."
  exit 1
fi

echo "[2/6] Kontroluji běh Dockeru..."
if ! docker info >/dev/null 2>&1; then
  if [[ "$OSTYPE" == "darwin"* ]] && [ -d "/Applications/Docker.app" ]; then
    echo "Spouštím Docker Desktop..."
    open -a Docker
    for _ in $(seq 1 45); do
      sleep 2
      if docker info >/dev/null 2>&1; then break; fi
    done
  fi
fi

if ! docker info >/dev/null 2>&1; then
  echo "Chyba: Docker neběží. Zapněte prosím Docker Desktop a spusťte skript znovu."
  exit 1
fi

# 3. Příprava .env s náhodnými tajemstvími
if [ ! -f ".env" ]; then
  echo "[3/6] Vytvářím konfigurační soubor .env..."
  cp .env.example .env
  SECRET1="$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")"
  SECRET2="$(node -e "console.log(require('crypto').randomBytes(24).toString('base64'))")"
  node -e "
    const fs = require('fs');
    let c = fs.readFileSync('.env', 'utf8');
    c = c.replace('change-me-to-a-long-random-string', process.argv[1]);
    c = c.replace('change-me-too', process.argv[2]);
    fs.writeFileSync('.env', c);
  " "$SECRET1" "$SECRET2"
else
  echo "[3/6] Soubor .env již existuje."
fi

# 4. Instalace závislostí
echo "[4/6] Instaluji závislosti (pnpm install)..."
pnpm install

# 5. PostgreSQL + seed při prvním spuštění
echo "[5/6] Spouštím PostgreSQL 16 v Dockeru..."
docker compose up -d db

for _ in $(seq 1 30); do
  if docker compose exec -T db pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done

if [ ! -f "storage/.initialized" ]; then
  echo "První spuštění: vytvářím tabulky, fotky a 400 ukázkových nabídek (pnpm db:reset)..."
  pnpm db:reset
  mkdir -p storage
  date -u +"%Y-%m-%dT%H:%M:%SZ" > storage/.initialized
else
  echo "Databáze je již připravena, aplikuji případné migrace..."
  pnpm db:migrate
fi

echo ""
echo "===================================================="
echo " ReaPorta je připravena! Spouštím server na portu 3000"
echo "   Admin    (/admin)     : admin@reaporta.test"
echo "   Makléř   (/dashboard) : makler@reaporta.test"
echo "   Uživatel (/ucet)      : uzivatel@reaporta.test"
echo "   Společné heslo        : Heslo12345!"
echo "===================================================="
echo ""

(sleep 3 && (command -v open >/dev/null 2>&1 && open "http://localhost:3000" || command -v xdg-open >/dev/null 2>&1 && xdg-open "http://localhost:3000" || true)) >/dev/null 2>&1 &

pnpm dev
