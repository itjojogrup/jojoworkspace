// Deploy only on the R2 account. No public reads, listing, or arbitrary keys.
const enc = new TextEncoder();
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
export default {
  async fetch(req, env) {
    const deny = () => new Response(null, { status: 403 });
    const path = new URL(req.url).pathname,
      ts = req.headers.get("x-time"),
      sig = req.headers.get("x-signature");
    if (
      !env.DOC_SECRET ||
      !/^\/workspace\/v2\/(ktp|cv|logo)\/(?:k2-)?[a-f0-9-]{36}\.(pdf|png|jpg)$/.test(
        path,
      ) ||
      !["GET", "PUT", "DELETE"].includes(req.method) ||
      !/^\d{13}$/.test(ts) ||
      Math.abs(Date.now() - Number(ts)) > 60000 ||
      !/^[a-f0-9]{64}$/.test(sig)
    )
      return deny();
    const expected = req.headers.get("x-content") || "";
    const payload = enc.encode([req.method, path, ts, expected].join("\n"));
    const signature = Uint8Array.from(sig.match(/../g), (s) => parseInt(s, 16));
    const verify = async (secret) => {
      const key = await crypto.subtle.importKey(
        "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"],
      );
      return crypto.subtle.verify("HMAC", key, signature, payload);
    };
    if (!(await verify(env.DOC_SECRET)) &&
        !(env.DOC_SECRET_PREVIOUS && await verify(env.DOC_SECRET_PREVIOUS)))
      return deny();
    const name = path.slice(1);
    if (req.method === "PUT") {
      if (!(Number(req.headers.get("content-length")) <= 5242908))
        return deny();
      const bytes = await req.arrayBuffer();
      if (
        bytes.byteLength <= 28 ||
        bytes.byteLength > 5242908 ||
        hex(await crypto.subtle.digest("SHA-256", bytes)) !== expected
      )
        return deny();
      const created = await env.DOCS.put(name, bytes, {
        onlyIf: new Headers({ "If-None-Match": "*" }),
      });
      if (!created) return new Response(null, { status: 412 });
    } else if (req.method === "DELETE") await env.DOCS.delete(name);
    else {
      const obj = await env.DOCS.get(name);
      return new Response(obj?.body || null, {
        status: obj ? 200 : 404,
        headers: {
          "cache-control": "private, no-store",
          "content-type": "application/octet-stream",
        },
      });
    }
    return new Response(null, { status: 204 });
  },
};
