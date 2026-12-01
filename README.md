# harimbola-public

Next.js (App Router, TypeScript, Tailwind) client SPA for the Harimbola patisserie.

## Development

```bash
npm install
npm run dev
```

Requires the API running on `http://localhost:8000` (see `../harimbola-api`) and the CDN on `http://localhost:8080` (see `../harimbola-cdn`), or use Docker:

```bash
docker compose up
```

## Environment

`.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CDN_URL=http://localhost:8080
```

## Images

Images are served by the CDN. In development, `next.config.ts` sets `images.unoptimized = true` because the Next.js image optimizer cannot fetch from `localhost` (security restriction). For production, remove `unoptimized: true` and configure `images.remotePatterns` with your production CDN domain so optimization is enabled.

Production `next.config.ts` snippet:

```ts
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.yourdomain.com", pathname: "/media/**" },
    ],
  },
  // ... other options
};
```