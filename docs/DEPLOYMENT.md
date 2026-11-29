# Deploying ImpactBridge to production

ImpactBridge runs as **one Node.js process**: it serves the API and the built web app on a single port. Data lives in one SQLite file. No external database or build server is needed at runtime.

## Checklist

1. **Node.js ≥ 22.5** on the host, or use the Docker image (Node 22).
2. **HTTPS** in front of the app (reverse proxy or platform TLS), with `TRUST_PROXY=1` set on the app.
3. **A persistent volume** for the SQLite file (`IMPACTBRIDGE_DB`, default `data/impactbridge.sqlite`), plus backups.
4. **Server-side environment variables** (see [`.env.example`](../.env.example)):
   - `BRAVE_SEARCH_API_KEY` – recommended,
   - `ANTHROPIC_API_KEY` – optional,
   - `ADMIN_TOKEN` – a long random value, if you want the diagnostics page.
5. **One instance only.** SQLite, rate limits and caches are local to the process. Scale up (CPU or memory), not out.
6. **Health check:** `GET /api/health` returns `200 {"ok":true}`.
7. **Smoke test after deploy:**
   - open `/`,
   - open `/#/demo/srebrny-krok`,
   - run one search in *Znajdź finansowanie* (find funding).

## Option A – Docker

```bash
docker build -t impactbridge .
```

```bash
docker run -d --name impactbridge --restart unless-stopped -p 127.0.0.1:8787:8787 -v impactbridge-data:/app/data --env-file .env -e TRUST_PROXY=1 impactbridge
```

What the image does:

- It builds the app in a separate stage and keeps only production dependencies.
- It runs as the unprivileged `node` user.
- It stores the database on the `/app/data` volume.
- It declares a `HEALTHCHECK` against `/api/health`.

On `docker stop`, the server stops accepting connections, finishes the requests in progress and closes the database. The 10-second limit fits within Docker's default stop timeout.

The image does not include the optional system tools for importing legacy `.doc`/`.rtf` forms (LibreOffice) or PDFs (`pdftotext`). Without them, DOCX/ODT import still works and the app shows a clear message for the other formats. To support them, add `apt-get install -y --no-install-recommends libreoffice-writer poppler-utils` to the final stage. LibreOffice adds about 400 MB to the image.

## Option B – Node directly (systemd)

```bash
npm ci
```

```bash
npm run build
```

```bash
npm prune --omit=dev
```

Example unit file, `/etc/systemd/system/impactbridge.service`:

```ini
[Unit]
Description=ImpactBridge
After=network-online.target

[Service]
WorkingDirectory=/srv/impactbridge
EnvironmentFile=/srv/impactbridge/.env
Environment=NODE_ENV=production TRUST_PROXY=1
ExecStart=/usr/bin/node --experimental-sqlite --disable-warning=ExperimentalWarning server/index.mjs
Restart=on-failure
User=impactbridge
TimeoutStopSec=15

[Install]
WantedBy=multi-user.target
```

## Reverse proxy and HTTPS

Put the app behind a reverse proxy that terminates TLS, and set `TRUST_PROXY=1`. Only then does the app:

- read the client address from `X-Forwarded-For`, which rate limits need; without a trusted proxy every visitor would share one limit,
- mark its cookie `Secure`,
- send `Strict-Transport-Security`.

Never set `TRUST_PROXY=1` when the app is reachable directly from the internet: the header can be forged.

Caddy (automatic HTTPS):

```
impactbridge.example.org {
    reverse_proxy 127.0.0.1:8787
}
```

nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8787;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 120s;   # a live search can take up to ~45 s
    client_max_body_size 25m;  # uploaded form templates (up to 15 MB, sent as base64)
}
```

## What the server already does

- **Security headers** on every response:
  - `X-Content-Type-Options`,
  - `X-Frame-Options: DENY`,
  - `Referrer-Policy`,
  - `Permissions-Policy`,
  - `Cross-Origin-Opener-Policy`,
  - `Strict-Transport-Security` (over HTTPS).
- **Content-Security-Policy on the page:**
  - only the app's own scripts, plus a hash of the inline theme script,
  - no third-party resources,
  - `frame-ancestors 'none'`.
- **Static files:**
  - gzip compression,
  - hashed assets cached for a year,
  - `index.html` revalidated on every visit,
  - `ETag`/`304`,
  - `404` for missing files instead of the app shell.

  After a new deploy, a browser holding an old page reloads once to fetch the new screens.
- **Robustness:**
  - malformed URLs and handler errors return an error response instead of stopping the process,
  - request and header timeouts,
  - a 1 MB JSON body limit (15 MB for form uploads),
  - graceful shutdown on `SIGTERM`/`SIGINT`.
- **Rate limits per client:**

  | Action | Limit |
  |---|---|
  | Searches | 6/min |
  | Assistant questions | 20/min |
  | AI tasks | 30 per 10 min |
  | Form uploads | 12 per 10 min |
  | Register checks | 10/min |
  | Network accounts, invitations and messages | separate limits each |

  The limit table is cleaned up periodically.
- **No secrets in the browser:** API keys are read only from server environment variables. The admin page requires `ADMIN_TOKEN`, compared in constant time.

## Backups

The SQLite file holds calls, versions and search history, plus all Network accounts, listings and messages. Back it up regularly with a consistent copy while the server runs:

```bash
sqlite3 data/impactbridge.sqlite ".backup 'backup/impactbridge-$(date +%F).sqlite'"
```

Grant-module profiles and drafts are stored in each user's browser, not on the server. Users can export them from *Ustawienia* (settings).

## Logs and monitoring

The server writes one JSON line per event to stdout: start-up, errors, AI task timings and shutdown. Collect stdout with your platform (`docker logs`, `journalctl -u impactbridge`). With `ADMIN_TOKEN` set, `/#/admin` shows the state of integrations, the database, recent searches and errors.

## Updating

Pull the new version, rebuild and restart. The old process finishes its requests first. The database schema migrates itself on start.

```bash
git pull
```

```bash
docker build -t impactbridge .
```

```bash
docker rm -f impactbridge
```

Then run the `docker run` command from Option A again.

## Dependencies

`npm audit --omit=dev` reports **0 vulnerabilities** in the dependencies that ship to production. The remaining advisories concern development tools only (the Vite dev server and Vitest), which are not part of the production build or the Docker image. Do not expose `npm run dev` to the internet.
