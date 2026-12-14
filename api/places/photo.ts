export default {
  async fetch(request: Request) {
    const name = new URL(request.url).searchParams.get('name');
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!name || !apiKey || !/^places\/[^/]+\/photos\/[^/]+$/.test(name)) {
      return new Response('Ungültige Fotoanfrage.', { status: 400 });
    }
    const url = `https://places.googleapis.com/v1/${name}/media?maxHeightPx=900&maxWidthPx=1200&key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(url);
    if (!upstream.ok) return new Response('Foto nicht verfügbar.', { status: upstream.status });
    return new Response(await upstream.arrayBuffer(), { headers: { 'Content-Type': upstream.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'public, max-age=3600' } });
  },
};
