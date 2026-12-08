const API_URL = "https://info104-2023-2-db.onrender.com";

// GET /api/comentarios?idApp: Todos los comentarios de una app ("filtrados" por idApp)
// Desde Next 15 ni los GET de route handlers ni fetch se guardan en caché por defecto;
// "no-store" deja explícito que siempre se piden comentarios frescos.

export async function GET(request) {
  const searchParams = request.nextUrl.searchParams;
  const idApp = searchParams.get("idApp");
  const idItem = searchParams.get("idItem");

  const response = await fetch(
    API_URL + `/api/comentarios?${idApp ? `idApp=${idApp}` : ""}${idItem ? `&idItem=${idItem}` : ""}`,
    {
      cache: "no-store",
    }
  );

  const data = await response.json();
  return Response.json(data);
}
