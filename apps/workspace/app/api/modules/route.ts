async function proxy(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth || !/^Bearer [a-f0-9]{64}$/i.test(auth))
    return new Response(null, { status: 401 });
  const api = process.env.MODULE_API ?? "http://127.0.0.1:8080";
  try {
    const res = await fetch(api + "/modules", {
      method: req.method,
      headers: { authorization: auth, "content-type": "application/json" },
      body: req.method === "PUT" ? await req.text() : undefined,
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    return new Response(res.ok ? res.body : null, {
      status: res.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
export { proxy as GET, proxy as PUT };
