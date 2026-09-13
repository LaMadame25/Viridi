import { getStore } from "@netlify/blobs";
import { getUser } from "@netlify/identity";

export default async (req, context) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Metodo non permesso" }), { status: 405 });
  }

  const user = await getUser();
  const roles = (user && user.roles) || [];
  if (!user || !roles.includes("admin")) {
    return new Response(JSON.stringify({ error: "Solo per amministratori" }), { status: 403 });
  }

  try {
    const { id } = await req.json();
    if (!id) {
      return new Response(JSON.stringify({ error: "Parametro mancante" }), { status: 400 });
    }

    const store = getStore({ name: "sannicola-campagne", consistency: "strong" });
    let data = (await store.get("all", { type: "json" })) || [];
    data = data.filter(c => c.id !== id);
    await store.setJSON("all", data);

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
