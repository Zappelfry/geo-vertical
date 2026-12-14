export default {
  async fetch(request: Request) {
    const url = new URL(request.url);
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng'));
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || !Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({ error: 'Ungültige Höhenanfrage.' }, { status: 400 });
    const response = await fetch(`https://maps.googleapis.com/maps/api/elevation/json?locations=${encodeURIComponent(`${lat},${lng}`)}&key=${encodeURIComponent(apiKey)}`);
    const data = await response.json();
    if (!response.ok || data.status !== 'OK' || !data.results?.[0]) return Response.json({ error: data.error_message || 'Höhendaten sind nicht verfügbar.' }, { status: 502 });
    return Response.json({ elevation: data.results[0].elevation, resolution: data.results[0].resolution }, { headers: { 'Cache-Control': 'no-store' } });
  },
};
