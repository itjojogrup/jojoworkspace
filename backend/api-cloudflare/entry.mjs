import compiled from "./build/worker/api_bg.wasm";
import * as bindings from "./build/worker/api_bg.js";
const instance = new WebAssembly.Instance(compiled, {"./api_bg.js": bindings});
bindings.__wbg_set_wasm(instance.exports);
instance.exports.__wbindgen_start();
export default {fetch: bindings.fetch};
