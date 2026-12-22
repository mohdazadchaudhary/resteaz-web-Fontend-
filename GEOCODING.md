# Geocoding

RestEaz uses a configurable geocoding provider to turn typed addresses into map
coordinates. The map-based coordinate picker remains the source of truth and the
fallback when geocoding is unavailable.

## What is implemented

- Backend `GeocodingService` with a `GeocodingProvider` interface and a
  `NominatimGeocodingProvider` (OpenStreetMap Nominatim) implementation.
- `GET /api/geocoding/search?query=<address>&limit=5` returns a list of
  `{ displayName, latitude, longitude, type }`.
- `GET /api/geocoding/reverse?latitude=<lat>&longitude=<lng>` returns one result.
- Frontend delivery panel: the **Find** button next to the address field sets
  the map destination from the first match. Clicking the map reverse-geocodes
  and fills the address only when the field is empty.
- If the provider fails, the API returns `503` and the UI tells the customer to
  pick the location on the map; the existing manual flow keeps working.

## Configuration

| Property | Environment variable | Default |
|---|---|---|
| `app.geocoding.enabled` | `GEOCODING_ENABLED` | `true` |
| `app.geocoding.provider` | `GEOCODING_PROVIDER` | `nominatim` |
| `app.geocoding.base-url` | `GEOCODING_BASE_URL` | `https://nominatim.openstreetmap.org` |
| `app.geocoding.user-agent` | `GEOCODING_USER_AGENT` | `RestEaz-dev/1.0` |

## Provider policy and production notes

The public Nominatim instance has a usage policy: send a valid `User-Agent` with
contact information, stay around one request per second, cache results and do
not bulk-geocode. Set `GEOCODING_USER_AGENT` to something that identifies your
deployment. For production, self-host Nominatim or use a commercial provider
(Mapbox, Google, LocationIQ, …) by implementing `GeocodingProvider` and setting
`app.geocoding.provider`.

## Privacy

The typed address (or the selected coordinate for reverse lookups) is sent to the
configured provider. Do not use geocoding for data you are not allowed to share
with that provider.

## Testing

`GeocodingServiceTest` covers query trimming, limit clamping, short queries,
coordinate validation, provider failure (`503`) and the disabled mode. The
Nominatim HTTP call itself is not unit tested; it is an external integration.
