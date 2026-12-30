# Setup Checklist — Test Deploy

Every step needed to get Accountability Partners running on Vercel, in order.
Tick each box as you go. If a step fails, stop and note the exact error.

---

## Where you are now

- [x] Code is on GitHub: `promo-ship-it/accountability-partners` (branch `main`)
- [x] Neon project created, migration SQL run
- [x] Vercel project created and connected to GitHub (pushes to `main` auto-deploy)
- [x] Env vars set: `AUTH_SECRET`, `CRON_SECRET`, `APP_ENV`, `ADMIN_EMAILS`, `APP_URL`
- [x] Deployed: **https://accountability-partners-gamma.vercel.app**
- [ ] **Add `DATABASE_URL` in Vercel and redeploy** (see below)
- [ ] Verify the app works (Step 5)
- [ ] Revoke the Vercel token used for setup (vercel.com/account/tokens)

> Note: `accountability-partners.vercel.app` (no `-gamma`) is a **different, older app**.
> This project's address is `accountability-partners-gamma.vercel.app`.

### Add DATABASE_URL (the one remaining required step)

1. Neon → your accountability-partners project → **Connect** → copy the connection string (pooling off).
2. Vercel → **accountability-partners** project → **Settings** → **Environment Variables**.
3. Key `DATABASE_URL`, paste the value, tick **Production**, **Save**.
4. **Deployments** → top deployment → **⋯** → **Redeploy**.
5. Open https://accountability-partners-gamma.vercel.app/api/health — expect `"db":true`.

---

## Step 1 — Check the database (optional, 1 minute)

1. Neon console → open the **accountability-partners** project → **SQL Editor**.
2. Paste and run:

   ```sql
   SELECT table_schema, count(*) FROM information_schema.tables
   WHERE table_schema NOT IN ('pg_catalog','information_schema')
   GROUP BY table_schema;
   ```

3. Expected: a row `public | 26`. Other schemas (for example `neon_auth`) can be ignored.
   - If `public` is more than 26, this database also holds another project's tables. It will still work, but the projects share one database.
   - If the migration showed an "already exists" error when you ran it, stop and fix that first.

---

## Step 2 — Add the remaining environment variables

**Where:** Vercel → your project → **Settings** → **Environment Variables**.
For each one: enter the **Key**, enter the **Value**, tick **Production** and **Preview**, click **Save**.

### Required (the app won't work without these)

| Key | Value | Notes |
|---|---|---|
| `DATABASE_URL` | *(already done)* | Neon → project → **Connect**. Use the connection string with pooling **off** for this test. |
| `AUTH_SECRET` | A random string, 32+ characters | Signs login sessions. Use a password generator (e.g. your password manager). Must be at least 16 characters. Never share or commit it. |
| `CRON_SECRET` | A different random string, 32+ characters | Protects the background-job endpoint. Same method as above. |
| `APP_ENV` | `production` | Exactly this word. |
| `APP_URL` | `https://placeholder.vercel.app` for now | Replaced with the real URL in Step 4. |
| `ADMIN_EMAILS` | The email you will sign up with | Gives that account access to `/admin`. Multiple emails: separate with commas. |

### Not needed for the first test (leave unset)

These have safe defaults. Without them the app still runs:

| Key | Default behavior if unset |
|---|---|
| `AI_PROVIDER`, `AI_API_KEY` | AI replies use built-in canned responses (free). |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET` | Trials work; the "Subscribe" button shows "billing not configured". |
| `EMAIL_PROVIDER`, `EMAIL_API_KEY` | Emails are logged, not sent. In-app notifications still work. |
| `BRAND_NAME`, `BRAND_STATEMENT_DESCRIPTOR`, `BRAND_SUPPORT_EMAIL` | "Accountability Partners", `ACCTPARTNERS`, `support@accountabilitypartners.app`. |
| `AI_BUDGET_ENABLED`, `AI_BUDGET_PCT` | Budget mode on at 20%. |

Full reference for every variable: [ENVIRONMENT.md](./ENVIRONMENT.md).

---

## Step 3 — Deploy

**If the Vercel project doesn't exist yet:**
1. Go to https://vercel.com/new and sign in with GitHub.
2. Find `promo-ship-it/accountability-partners` → **Import**.

   **Repo not listed?** The repo is private, so Vercel only sees it if its GitHub app has access:
   - Go to https://github.com/settings/installations (signed in as `promo-ship-it`).
   - Next to **Vercel** → **Configure** → **Repository access** → add `accountability-partners` (or choose **All repositories**) → **Save**.
   - Vercel not listed there? The app isn't installed: on https://vercel.com/new click **Add GitHub Account** / **Continue with GitHub** and approve access.
   - Still missing? Check Vercel → **Account Settings** → **Authentication** is connected to the `promo-ship-it` GitHub account.
   - Then refresh https://vercel.com/new.

   If you added `DATABASE_URL` before the project existed, it was saved somewhere else — add it again here.
3. Expand **Environment Variables** and add everything from Step 2.
4. Click **Deploy**. Wait for the build to finish (a few minutes).

**If the project already exists:**
1. Vercel → your project → **Deployments** tab.
2. Top deployment → **⋯** menu → **Redeploy**.

Env var changes only take effect on a new deployment. Redeploy after any change.

---

## Step 4 — Set the real APP_URL

1. After the deploy finishes, copy the URL from the project page
   (looks like `https://accountability-partners-xxxx.vercel.app`).
2. **Settings** → **Environment Variables** → edit `APP_URL` → paste the real URL (no trailing slash) → **Save**.
3. **Deployments** → top deployment → **⋯** → **Redeploy**.

---

## Step 5 — Verify it works

Replace `<url>` with your real URL.

- [ ] Open `<url>/api/health`. Expect `"status":"ok"` and `"db":true`.
      If `"db":false`, `DATABASE_URL` is wrong or the migration didn't run.
- [ ] Open `<url>` — the landing page loads.
- [ ] Click **Start free trial**, sign up with the email in `ADMIN_EMAILS`.
- [ ] Complete onboarding (3 steps).
- [ ] On the home screen, add a commitment, then mark it **Done**. A partner message appears.
- [ ] Add another commitment and mark it **Missed**. A different partner message appears.
- [ ] Open `<url>/admin`. You see the owner dashboard with your account listed.

Send the results (or any error) back so it can be fixed.

---

## Step 6 — Later: real AI (costs money per use, capped by budget mode)

1. Create an API key at https://platform.openai.com/api-keys.
2. Add in Vercel: `AI_PROVIDER` = `openai`, `AI_API_KEY` = your key.
3. Redeploy. `<url>/api/health` should show `"aiLive":true`.

---

## Step 7 — Later: Stripe in TEST mode

Use Stripe **test mode** (toggle in the Stripe Dashboard) so no real money moves.

1. **Product + price:** Stripe → **Product catalog** → **Add product** →
   name `Accountability Partners — Membership`, recurring, **$35 / month** → save.
   Copy the **Price ID** (`price_...`).
2. **Secret key:** Stripe → **Developers** → **API keys** → copy the **Secret key** (`sk_test_...`).
3. **Webhook:** Stripe → **Developers** → **Webhooks** → **Add endpoint**
   - URL: `<url>/api/webhooks/stripe`
   - Events: `checkout.session.completed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`
   - Save, then copy the **Signing secret** (`whsec_...`).
4. **Add in Vercel:** `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`. Redeploy.
5. **Test:** in the app, click **Subscribe**, pay with test card `4242 4242 4242 4242`,
   any future expiry, any CVC. Your account should show as active.

The Stripe checkout and webhook code has not yet been run against real Stripe. Expect to fix things in this step.

---

## Step 8 — Before real customers

- [ ] Upgrade to **Vercel Pro** (~$20/mo). Hobby is for non-commercial use.
- [ ] Change the cron back to hourly: in `vercel.json`, set `"schedule"` to `"0 * * * *"`.
- [ ] Decide Stripe structure: separate Stripe account for this project, or a separate product in your existing account. See [BILLING.md](./BILLING.md).
- [ ] Switch Stripe from test keys to live keys and create a live webhook.
- [ ] Set final `BRAND_*` values and Stripe Dashboard branding (business name, logo, statement descriptor).
- [ ] Optional: email via Resend (`EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`), custom domain.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Build fails in Vercel | Error in build log | Copy the last ~30 lines of the log and send them. |
| `/api/health` shows `"db":false` | Bad `DATABASE_URL` or migration not run | Re-copy the string from Neon **Connect**; re-check Step 1. |
| Sign-up says "Something went wrong. Reference: XXXX" | Server error | Vercel → project → **Logs**, search for the reference code, send the line. |
| Can't log in / logged out right away | `AUTH_SECRET` missing or changed | Set it once and don't change it (changing it logs everyone out). |
| `/admin` says "Admin access required" | Email not in `ADMIN_EMAILS` | Add the exact email, redeploy. |
| Changes not showing up | Didn't redeploy | **Deployments** → **Redeploy**. |
