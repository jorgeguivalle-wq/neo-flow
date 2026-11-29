
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Verificação do webhook pela Meta
    if (request.method === "GET" && url.pathname === "/webhook") {
      const mode = url.searchParams.get("hub.mode");
      const token = url.searchParams.get("hub.verify_token");
      const challenge = url.searchParams.get("hub.challenge");

      if (mode === "subscribe" && token === env.META_VERIFY_TOKEN) {
        return new Response(challenge, { status: 200 });
      }

      return new Response("Verificação inválida", { status: 403 });
    }

    // Recebimento de mensagens da Meta
    if (request.method === "POST" && url.pathname === "/webhook") {
      const body = await request.json();

      console.log("Evento recebido da Meta:", JSON.stringify(body));

      return new Response("EVENT_RECEIVED", { status: 200 });
    }

    return new Response("Lalá - Servidor Tralalá", { status: 200 });
  },
};
