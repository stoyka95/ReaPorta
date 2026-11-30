#!/usr/bin/env bash
set -euo pipefail

echo ""
echo "=========================================================="
echo "   ReaPorta — Kompletní instalace a zkopírování na PC     "
echo "=========================================================="
echo ""

if ! command -v git >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    brew install git
  elif command -v sudo >/dev/null 2>&1 && command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update && sudo apt-get install -y git
  else
    echo "Nainstalujte prosím Git a spusťte příkaz znovu."
    exit 1
  fi
fi

if ! command -v node >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    brew install node@22
  else
    echo "Nainstalujte prosím Node.js 22 LTS (https://nodejs.org/) a spusťte příkaz znovu."
    exit 1
  fi
fi

if ! command -v docker >/dev/null 2>&1; then
  if [[ "${OSTYPE:-}" == "darwin"* ]] && command -v brew >/dev/null 2>&1; then
    brew install --cask docker
  else
    echo "Nainstalujte prosím Docker Desktop (https://www.docker.com/products/docker-desktop/) a spusťte příkaz znovu."
    exit 1
  fi
fi

BASE_DIR="$HOME/Desktop"
if [ ! -d "$BASE_DIR" ]; then
  BASE_DIR="$HOME"
fi
TARGET_DIR="$BASE_DIR/ReaPorta"

if [ -d "$TARGET_DIR/.git" ]; then
  echo "Aktualizuji existující složku $TARGET_DIR..."
  cd "$TARGET_DIR"
  git pull origin main
else
  echo "Kopíruji projekt ReaPorta do $TARGET_DIR..."
  git clone https://github.com/stoyka95/ReaPorta.git "$TARGET_DIR"
  cd "$TARGET_DIR"
fi

bash "$TARGET_DIR/spustit-mac-linux.sh"
