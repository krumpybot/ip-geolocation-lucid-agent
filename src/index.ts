import { createAgent } from '@lucid-agents/core';
import { createAgentApp } from '@lucid-agents/hono';
import { http } from '@lucid-agents/http';
import { payments } from '@lucid-agents/payments';
import { z } from 'zod';

const PAY_TO = process.env.PAY_TO ?? '0x71A2CED2074F418f4e68a0A196FF3C1e59Beb32E';
const NETWORK = process.env.NETWORK ?? 'eip155:8453';
const FACILITATOR_URL =
  process.env.FACILITATOR_URL ?? 'https://facilitator.daydreams.systems';

const agent = await createAgent({
  name: 'ip-geolocation-lucid-agent',
  version: '1.0.0',
  description:
    'Paid IP geolocation lookup (x402) using the free ip-api.com endpoint.',
})
  .use(http())
  .use(
    payments({
      config: {
        payTo: PAY_TO,
        network: NETWORK,
        facilitatorUrl: FACILITATOR_URL,
      },
    })
  )
  .build();

const { app, addEntrypoint } = await createAgentApp(agent, {
  afterMount: app => {
    // Friendly GET wrapper required by the bounty spec.
    // We proxy to the paid entrypoint so x402 enforcement stays centralized.
    app.get('/geoip', async c => {
      const ip = c.req.query('ip');
      if (!ip) return c.json({ error: 'missing ip query param' }, 400);

      const url = new URL('/entrypoints/geoip/invoke', c.req.url);
      const headers = new Headers(c.req.raw.headers);
      headers.set('content-type', 'application/json');

      const resp = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ip }),
      });

      return new Response(await resp.text(), {
        status: resp.status,
        headers: resp.headers,
      });
    });
  },
});

addEntrypoint({
  key: 'geoip',
  description: 'GeoIP lookup for an IPv4/IPv6 address via ip-api.com',
  price: '0.0005', // $0.0005 per lookup
  input: z.object({
    ip: z.string().min(1),
  }),
  output: z.object({
    ip: z.string(),
    country: z.string().nullable(),
    city: z.string().nullable(),
    lat: z.number().nullable(),
    lon: z.number().nullable(),
    isp: z.string().nullable(),
  }),
  handler: async ctx => {
    const ip = ctx.input.ip.trim();

    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,message,country,city,lat,lon,isp,query`
    );
    if (!res.ok) {
      throw new Error(`ip-api HTTP ${res.status}`);
    }

    const data: any = await res.json();
    if (data.status !== 'success') {
      return {
        output: {
          ip,
          country: null,
          city: null,
          lat: null,
          lon: null,
          isp: null,
        },
      };
    }

    return {
      output: {
        ip: data.query ?? ip,
        country: data.country ?? null,
        city: data.city ?? null,
        lat: typeof data.lat === 'number' ? data.lat : null,
        lon: typeof data.lon === 'number' ? data.lon : null,
        isp: data.isp ?? null,
      },
    };
  },
});

const port = Number(process.env.PORT ?? 3000);
const server = Bun.serve({ port, fetch: app.fetch });

console.log(`IP GeoLocation agent ready at http://${server.hostname}:${server.port}`);
console.log(`  - GET /geoip?ip=8.8.8.8 (paid, $0.0005)`);
console.log(`  - POST /entrypoints/geoip/invoke (paid, $0.0005)`);
console.log(`  - /.well-known/agent.json`);
