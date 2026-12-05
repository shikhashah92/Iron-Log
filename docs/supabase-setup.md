# Supabase setup for online backup (your steps)

About 20 minutes. Menu names are as of late 2026; if one has moved, search the dashboard for it.

## 1. Create the project
1. Sign up at supabase.com (GitHub login is fine). Create an organization on the **Free** plan.
2. **New project:** name it `uplift`, set a strong database password (save it in your password manager, the app never needs it), and pick the region nearest your users (e.g. **Mumbai, ap-south-1**).
3. **Data access** (on the same form): **Enable Data API** ON (the app talks to it). **Grant API access to new tables automatically** OFF (the schema grants exactly what's needed). **Enable RLS on new tables automatically** ON (a safety net; the schema turns RLS on anyway).

## 2. Create the tables
**SQL Editor → New query →** paste all of `supabase/schema.sql` from this repo **→ Run**. You should see "Success. No rows returned".
Check: **Table Editor** shows `backups` and `backup_log`, each with a "RLS enabled" badge.

## 3. Turn on 6-digit email codes
1. **Authentication → Sign In / Providers → Email:** Email enabled. **Email OTP Length = 6**, **Email OTP Expiration = 600** (10 minutes). Save.
2. **Authentication → Sign In / Providers:** leave **Allow new users to sign up** ON. The first code creates the account.
3. **Email templates** (Authentication sidebar, under **Notifications → Emails → Templates**, or open `https://supabase.com/dashboard/project/_/auth/templates`): the default templates send a *link*. Edit **both** "Magic link or OTP" (used for returning users) and "Confirm sign up" (used for new users) so they send the *code*. **Templates can only be edited once custom SMTP is on (step 4)**; until then Supabase sends its default email, which has a link and no code. For testing, step 4 works without a domain (see the note there).
   - Subject: `Your Uplift code: {{ .Token }}`
   - Body (Source view): paste all of `supabase/email-code.html` (Uplift colours; shows the 6-digit code in a mint box).
4. **Authentication → URL Configuration → Site URL:** `https://app.getuplift.pro/`

## 4. Real email sending (needed before real users)
Supabase's built-in sender is for testing only: a few emails an hour, and only to your team's addresses. For real users:
1. You need a **domain you own** (e.g. `uplift.app`, around ₹800–1,000 a year if you don't have one). Providers won't send to everyone from a `github.io` address.
2. Create a free **Resend** account (resend.com, 3,000 emails a month and 100 a day free) → **Domains → Add** your domain → add the DNS records it shows at your domain registrar → wait for "Verified".
3. Resend → **API Keys → Create** (sending access).
4. Supabase → **Authentication → Emails → SMTP Settings tab → Enable custom SMTP:**
   host `smtp.resend.com`, port `465`, user `resend`, password = the Resend API key, sender `no-reply@yourdomain`, name `Uplift`.
5. **Authentication → Rate Limits:** raise "emails sent per hour" to about 100.

**For testing, before you have a domain:** skip the Resend domain step, create the API key, and use sender `onboarding@resend.dev`. Resend then delivers only to the email address of your Resend account, which is enough to test sign-in. The built-in sender can't be used, because its templates can't be edited and so it never sends the code.

## 5. Send me two values
**Project Settings → API Keys** (or **Data API**):
- **Project URL**, like `https://abcd1234.supabase.co`
- **Publishable key** (`sb_publishable_…`, or the older "anon public" key)

Both are meant to be public: they ship inside the app, and RLS protects the data. **Never send the `service_role` / secret key or the database password**, to me or anyone.

## Good to know
- **Free tier:** 500 MB database, roughly 2,000+ users at ~200 KB each. The project pauses after a week with no requests, which daily backups prevent once people use it.
- **Seeing data:** Table Editor shows everyone's backups (you're the admin). That's the "no encryption" decision; the privacy wording in the app will say so plainly.
- **Removing a user completely:** Authentication → Users → the user → Delete. In-app "Delete online backup" removes their data; deleting the login itself is this manual step.
