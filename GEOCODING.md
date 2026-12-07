# Geocoding integration (not implemented)

RestEaz currently does **not** geocode addresses, and the delivery flow does not
pretend to. This document records the current behavior and how to add a real
geocoding service later without changing the rest of the delivery design.

## Current behavior

- The customer types the delivery address in the delivery panel. It is stored
  verbatim on the order (`deliveryAddress`) and on the delivery record.
- Coordinates come from clicking the map (`deliveryLatitude` /
  `deliveryLongitude`). The UI shows the selected coordinates and validates
  their ranges before checkout.
- The backend plans the route and calculates the fee from those coordinates.
  It never guesses coordinates from the address text.

## Where geocoding would plug in

1. **Address search (forward geocoding)** - as the customer types an address,
   call a geocoder and show suggestions; selecting one sets the map
   destination and fills the address.
2. **Reverse geocoding** - when the customer clicks the map, resolve the
   coordinate to a human-readable address and pre-fill the address field
   (the customer can still edit it).

Both hooks belong in `components/DeliveryPanel.tsx`; no routing or pricing code
changes are needed because those already consume coordinates.

## Recommended architecture

Do not call the geocoder directly from the browser with a secret API key.
Expose a small backend facade instead, for example:

```
POST /api/geocoding/search   { "query": "Bandra West Mumbai", "limit": 5 }
POST /api/geocoding/reverse  { "latitude": 19.0607, "longitude": 72.8362 }
```

The backend can then use:

- **Nominatim (OpenStreetMap)** - no key, but requires a descriptive
  `User-Agent`, a public usage policy (max ~1 request/second, caching, no bulk
  queries). Self-host it for production traffic.
- **Mapbox Geocoding**, **Google Geocoding** or **LocationIQ** - API-key based,
  better quality for Indian addresses, with quota/billing implications.

Keep provider credentials in backend environment variables (never
`NEXT_PUBLIC_*`), cache common queries, and add a timeout/fallback so checkout
still works when the geocoder is down.

## Data model

No schema change is required to start: geocoding only fills the existing
`deliveryAddress` and destination coordinates. If you later want to keep the
geocoder's confidence/place id, add nullable columns to the order or delivery
record rather than replacing the customer-entered address.

## Testing checklist when it is added

- Address suggestion selected -> coordinates and address both update.
- Map click -> reverse-geocoded address is editable and coordinates win.
- Geocoder timeout/failure -> manual address + map selection still works.
- No API keys are present in the frontend bundle.
