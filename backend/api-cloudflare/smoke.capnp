using Workerd = import "/workerd/workerd.capnp";
const config :Workerd.Config = (
 services = [(name = "api", worker = (
 compatibilityDate = "2026-01-01",
 modules = [
 (name = "entry.mjs", esModule = embed "entry.mjs"),
 (name = "build/worker/api_bg.js", esModule = embed "build/worker/api_bg.js"),
 (name = "build/worker/api_bg.wasm", wasm = embed "build/worker/api_bg.wasm")
 ]))],
 sockets = [(name = "http", address = "127.0.0.1:8788", http = (), service = "api")]
);
