#!/bin/bash
set -eu
out=${1:-build/preview.html}
cd "$(dirname "$0")/.."
mkdir -p "$(dirname "$out")"
{
  echo '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>三人行 · SanRenXing</title><body>'
  cat preview/header.html assets/ui.css
  python3 covers.py
  echo '</style><script>'
  cat assets/ledger.js assets/ui.js preview/start.js
  echo '</script></body></html>'
} > "$out"
