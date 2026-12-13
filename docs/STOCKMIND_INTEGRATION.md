# StockMind routing integration

## Architecture

`kartal.dev` remains the Next.js application and the public entry point.
Next.js proxies only `/stockmind` and `/stockmind/:path*` to the independent
StockMind Vercel origin. The browser URL remains on `kartal.dev`, while the
rewrite removes the `/stockmind` prefix before forwarding the request.

The repositories and Vercel projects remain independent. No DNS changes or
global Next.js `basePath` or `trailingSlash` settings are required. If
`STOCKMIND_ORIGIN` is absent, Next.js adds no rewrite and the existing website
continues to use its current routes.

## Environment variable

Set the server-side `STOCKMIND_ORIGIN` variable to the StockMind deployment's
origin only, for example `https://stockmind.example`. Do not add a path, query,
fragment, username, or password. Trailing slashes are normalized.

The value is read while Next.js loads its configuration, so set it before
building the deployment. Do not use a `NEXT_PUBLIC_` prefix. `.env.example`
contains only a reserved example hostname; use `.env.local` for local work and
do not commit that file.

The configuration rejects non-HTTPS values and hosts that match the known
website domains or the current Vercel deployment/production/branch host.

## Vercel setup

In the `kartaldev` Vercel project's Environment Variables settings, configure
`STOCKMIND_ORIGIN` separately for the Preview and Production environments.
Use the corresponding publicly reachable StockMind origin for each context;
the final Production URL has not yet been selected. Changing this variable
requires a new `kartaldev` deployment.

Confirm that the target origin is reachable through server-side requests.
Vercel Deployment Protection on a generated deployment URL can return an
authentication response instead of the StockMind application. Do not put a
protection-bypass secret in this repository or in the rewrite destination.
Keep application authentication in StockMind itself.

No Vercel settings are changed by this code change.

## Preview testing

1. Deploy this branch as a `kartaldev` Preview with a safe, non-production
   StockMind origin configured for Preview.
2. Check `/stockmind` and `/stockmind/`, plus a nested route and its direct
   refresh.
3. Check that the JavaScript, CSS, images, fonts, and any API requests use
   paths routed to the intended service, and inspect browser/network errors.
4. Verify query strings reach the StockMind application and that the browser
   remains on the `kartal.dev` Preview URL.
5. Do not run destructive or production-data tests against a production
   StockMind origin.

Next.js preserves the current slash policy: with the default configuration,
the slash-terminated route may redirect to its slashless counterpart. The
rewrite supports the route forms without changing global slash behavior.

## Production deployment procedure

1. Select and verify StockMind's final Production origin and its
   Deployment Protection behavior.
2. Confirm StockMind is deployed and serves its SPA fallback and assets from
   the stripped, root-relative paths described below.
3. Add the final origin as `STOCKMIND_ORIGIN` for Production in the
   `kartaldev` Vercel project.
4. After explicit production deployment approval, deploy the reviewed
   `kartaldev` branch through the normal production process.
5. Verify the root website, existing article routes, StockMind assets,
   nested-route refresh, query strings, and application authentication.

This preparation does not itself configure Vercel variables or deploy either
project.

## Vite base path and asset routing

The public browser URL contains `/stockmind`, but the rewrite removes that
prefix before contacting the Vite origin:

| Browser request | Upstream request |
| --- | --- |
| `/stockmind` | `/` |
| `/stockmind/assets/example.js` | `/assets/example.js` |
| `/stockmind/assets/example.css` | `/assets/example.css` |
| `/stockmind/inventory?view=all` | `/inventory?view=all` |

For the integrated build, configure Vite to emit public asset URLs with the
`/stockmind/` prefix (for example, `base: "/stockmind/"`). This ensures the
browser requests assets through the proxy, which then strips the prefix for
the upstream Vite deployment. A root-based asset URL such as `/assets/...`
would bypass this rewrite and target the main website instead.

If StockMind uses a client-side router, configure its basename as
`/stockmind`. Ensure its Vercel deployment serves the SPA entry point for
unknown application routes. API and other requests must also use the
`/stockmind` prefix or have separate, explicitly scoped rewrites. If the
StockMind project must also run directly at its own Vercel root URL, coordinate
an environment-specific Vite base and router setup in that repository.

## Rollback

If the integration causes errors, revert the `kartaldev` integration change
and redeploy the previous production revision after approval. Removing the
rewrite makes `/stockmind` stop proxying; it does not change the independent
StockMind deployment. If the issue is the upstream deployment, roll back that
Vercel project independently.

## Future application integrations

Reserve a unique path prefix for each independent application and add
explicitly scoped rewrites in `next.config.ts`. Strip only that application's
prefix and point to its own validated server-side origin variable. Keep the
origin server-side, validate HTTPS origins, reject self-hosts, and avoid
catch-all rewrites that can capture existing Next.js routes or static assets.
Repeat the Preview, refresh, asset, query, authentication, and SEO checks for
each new path.
