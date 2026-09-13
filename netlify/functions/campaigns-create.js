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
    const body = await req.json();
    const { titolo, categoria, descrizione, durataGiorni } = body;

    if (!titolo || typeof titolo !== "string" || !titolo.trim()) {
      return new Response(JSON.stringify({ error: "Titolo mancante" }), { status: 400 });
    }

    const now = Date.now();
    const giorni = (typeof durataGiorni === "number" && durataGiorni > 0) ? durataGiorni : null;

    const newCampagna = {
      id: "c" + now + "-" + Math.random().toString(36).slice(2, 7),
      titolo: titolo.trim().slice(0, 100),
      categoria: (typeof categoria === "string" && categoria.trim()) ? categoria : "Tutte",
      descrizione: (typeof descrizione === "string" && descrizione.trim()) ? descrizione.trim().slice(0, 300) : null,
      creatoDa: (user.userMetadata && user.userMetadata.full_name) || user.email.split("@")[0],
      dataInizio: now,
      dataFine: giorni ? now + giorni * 86400000 : null,
      createdAt: now
    };

    const store = getStore({ name: "sannicola-campagne", consistency: "strong" });
    const data = (await store.get("all", { type: "json" })) || [];
    data.unshift(newCampagna);
    await store.setJSON("all", data);

    return new Response(JSON.stringify(newCampagna), {
      status: 201,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
};
