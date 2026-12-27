#!/bin/sh
# Compiles the Blood sources into web/bloodline.wasm. Needs the Blood named in workspace.blood, and Clang and lld 19 or newer.
set -eu
cd "$(dirname "$0")/.."
BLOOD_WASM_LD="$PWD/tools/link.sh" blood build bloodline --target wasm32-unknown-unknown --emit cdylib --opt 3 -o web/bloodline.wasm
