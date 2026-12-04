const KV_KEY = "vocab_notebook_state_v1";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/sync") {
      if (!env.VOCAB_KV) {
        return Response.json(
          { error: "VOCAB_KV binding not configured" },
          { status: 500 }
        );
      }

      if (request.method === "GET") {
        const raw = await env.VOCAB_KV.get(KV_KEY);
        if (!raw) {
          return Response.json(
            { empty: true },
            { headers: { "Cache-Control": "no-store" } }
          );
        }
        return new Response(raw, {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store"
          }
        });
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const payload = {
            progress: {
              mastered: Array.isArray(body?.progress?.mastered)
                ? body.progress.mastered
                : [],
              needsPractice: Array.isArray(body?.progress?.needsPractice)
                ? body.progress.needsPractice
                : []
            },
            customEntries: Array.isArray(body?.customEntries)
              ? body.customEntries
              : [],
            listConfig: {
              deletedBuiltInLists: Array.isArray(
                body?.listConfig?.deletedBuiltInLists
              )
                ? body.listConfig.deletedBuiltInLists
                : [],
              renamedBuiltInLists:
                body?.listConfig?.renamedBuiltInLists &&
                typeof body.listConfig.renamedBuiltInLists === "object"
                  ? body.listConfig.renamedBuiltInLists
                  : {}
            },
            updatedAt: Date.now()
          };

          await env.VOCAB_KV.put(KV_KEY, JSON.stringify(payload));
          return Response.json({ ok: true, updatedAt: payload.updatedAt });
        } catch (err) {
          return Response.json(
            { error: "Invalid JSON payload" },
            { status: 400 }
          );
        }
      }

      return new Response("Method Not Allowed", { status: 405 });
    }

    // Serve index.html and other static files from ./public
    return env.ASSETS.fetch(request);
  }
};
