async function session(req: Request) {
  const headers = new Headers({ "content-type": "application/json" });
  if (req.method === "DELETE")
    headers.set("authorization", req.headers.get("authorization") || "");
  else if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  try {
    const res = await fetch(
      (process.env.MODULE_API ?? "http://127.0.0.1:8080") + "/session",
      {
        method: req.method,
        headers,
        body: req.method === "POST" ? await req.text() : undefined,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      },
    );
    return new Response(res.status === 200 ? res.body : null, {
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
export { session as POST, session as DELETE };
