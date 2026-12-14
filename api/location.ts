export default {
  async fetch(request: Request) {
    const url = new URL(request.url);
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng'));
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey || !Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({ error: 'Ungültige Standortanfrage.' }, { status: 400 });
    const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}&key=${encodeURIComponent(apiKey)}`);
    const data = await response.json();
    if (!response.ok || data.status !== 'OK') return Response.json({ error: data.error_message || 'Plus Code nicht verfügbar.' }, { status: 502 });
    return Response.json({ plusCode: data.plus_code?.global_code || data.results?.[0]?.plus_code?.global_code || null }, { headers: { 'Cache-Control': 'no-store' } });
  },
};
