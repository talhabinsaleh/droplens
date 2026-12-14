# DropLens

Find the keywords Google's AI Overviews took. DropLens connects to Google Search Console, compares two periods and sorts every query (or page) that lost clicks into:

- **AI Overview pattern**: impressions held (≥80%), average position no worse than +1, clicks down 30%+ (queries with 10+ clicks before). People still see the result but stop clicking, which is what an AI answer at the top of Google does.
- **Ranking drop**: average position got worse by more than 1, or the query disappeared.
- **Less demand**: impressions fell while rank held.

Then it makes a one-page, agency-branded client report (print to PDF) and a CSV.

Live: https://droplens-7n1.pages.dev · Demo: https://droplens-7n1.pages.dev/app?demo=1 · Part of [Talha Labs](https://talha-labs.pages.dev).

## How it works

| Part | Tech |
|---|---|
| Frontend | Next.js 16 (static export), Tailwind v4 |
| API | Cloudflare Pages Functions (`functions/`) |
| Database | Cloudflare D1: users, trial/plan, sessions |
| Auth | Google OAuth 2.0 (`openid email profile webmasters.readonly`, offline access) |

- The server stores only the user's profile, plan and an **AES-GCM encrypted** Google refresh token.
- `/api/token` returns a short-lived access token **only while the trial or paid plan is active**. The browser then calls the Search Console API directly, so no search data is stored on the server.
- New users get a 7-day trial. An admin activates paid accounts at `/admin` (+1 month, +1 year, extend trial, disable).

```
src/lib/analyze.ts      the classification logic (unit-tested)
src/lib/gsc.ts          Search Console client (paging past 25k rows)
src/app/app/            the app + printable client report
src/app/admin/          user admin
functions/api/          auth/google, auth/callback, auth/logout, me, token, settings, admin/users
server/lib.ts           sessions, encryption, trial rules (unit-tested)
migrations/             D1 schema
```

## Run and deploy

```bash
npm install
npm test            # 18 unit tests
npm run deploy      # next build + wrangler pages deploy
```

One-time setup:

```bash
npx wrangler d1 create droplens                        # put the id in wrangler.toml
npx wrangler d1 migrations apply droplens --remote
npx wrangler pages secret put GOOGLE_CLIENT_ID     --project-name droplens
npx wrangler pages secret put GOOGLE_CLIENT_SECRET --project-name droplens
npx wrangler pages secret put SESSION_SECRET       --project-name droplens   # random 32+ chars
npx wrangler pages secret put ADMIN_KEY            --project-name droplens
```

Google Cloud: create an OAuth client (Web application) with redirect URI `https://<your-domain>/api/auth/callback`, and enable the **Google Search Console API**.

## License

MIT
