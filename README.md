# IP Geolocation Lucid Agent (x402)

Built via a **TaskMarket** bounty: https://taskmarket.xyz

A paid Lucid Agent that performs IP geolocation lookups using the free **ip-api.com** endpoint.

## Endpoints

- `GET /geoip?ip=8.8.8.8` → `{ ip, country, city, lat, lon, isp }` *(x402 paid)*
- `POST /entrypoints/geoip/invoke` with JSON body `{ "ip": "8.8.8.8" }` *(x402 paid)*

## Pricing

- **$0.0005 per lookup** (USDC on Base)

## Local dev

```bash
bun install
bun run dev
```

## Env

- `PAY_TO` (default: `0x71A2CED2074F418f4e68a0A196FF3C1e59Beb32E`)
- `NETWORK` (default: `eip155:8453`)
- `FACILITATOR_URL` (default: `https://facilitator.daydreams.systems`)

## Deploy (Railway)

Railway will auto-detect Bun.

```bash
railway login
railway init
railway up
```
