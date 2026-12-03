// Read-only, targeted check; prints suggested geocodes without changing provider data.
import { readFileSync } from 'node:fs';
const { records } = JSON.parse(readFileSync(new URL('../research/approved-rig-service-locations-2026-12-03.json', import.meta.url), 'utf8'));
const key = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
if (!key) { console.log(JSON.stringify({ error: 'No Places API key configured' })); process.exit(0); }
const selected = [3, 5, 7, 12, 14, 17, 23, 25];
for (const id of selected) {
  const record = records[id - 1];
  try {
    const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location,places.businessStatus' },
      body: JSON.stringify({ textQuery: `${record.Company} ${record.Address} ${record.City} ${record.State}`, regionCode: 'US', pageSize: 2 })
    });
    const data = await response.json();
    console.log(JSON.stringify({ id, query: `${record.Address}, ${record.City}, ${record.State}`, status: response.status, places: data.places || [], error: data.error?.status }));
    if (!response.ok) break;
  } catch { console.log(JSON.stringify({ id, error: 'Request failed or timed out' })); }
}
