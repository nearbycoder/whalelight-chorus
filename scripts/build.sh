#!/bin/sh
# No toolchain downloads or global configuration. Caches cannot be in the checkout.
set -eu
cd "$(dirname "$0")/.."
BLOOD=${BLOOD:-"$HOME/.blood/toolchains/v0.0.28/blood"}
if [ ! -x "$BLOOD" ]; then BLOOD=blood; fi
"$BLOOD" --version | grep -q '^blood 0\.0\.28 ' || { echo "Use Blood 0.0.28." >&2; exit 1; }
if [ "$(uname)" = Darwin ]; then
  for suffix in @22 ""; do
    cc="/opt/homebrew/opt/llvm$suffix/bin/clang"
    ld="/opt/homebrew/opt/lld$suffix/bin/wasm-ld"
    if [ -x "$cc" ]; then export BLOOD_CC=${BLOOD_CC:-"$cc"}; fi
    if [ -x "$ld" ]; then export BLOOD_WASM_LD=${BLOOD_WASM_LD:-"$ld"}; fi
  done
fi
if [ -z "${BLOOD_CACHE_DIR:-}" ]; then
  BLOOD_CACHE_DIR=$(mktemp -d "${TMPDIR:-/tmp}/whalelight.XXXXXXXX")
  export BLOOD_CACHE_DIR
  trap 'rm -rf "$BLOOD_CACHE_DIR"' EXIT
fi
export BLOOD_DAEMON=0 BLOOD_CPU=-mno-simd128
node scripts/fields.mjs
node scripts/catalog.mjs
cd sim
"$BLOOD" build sim --emit cdylib --target wasm32-unknown-unknown --opt 2 -o ../play/game.wasm
chmod 644 ../play/game.wasm
