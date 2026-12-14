#!/bin/sh
set -eu
cargo build --locked --release --target wasm32-unknown-unknown -p workspace-api-cloudflare
wasm-bindgen --target bundler --out-dir build/worker --out-name api ../../target/wasm32-unknown-unknown/release/workspace_api_cloudflare.wasm
