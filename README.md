# Contacts + Events + SMS demo

Single-user demo app for:
- Contacts + groups
- Events
- Invites + manual RSVP tracking
- SMS templates with placeholders
- Phone-first sending via native Messages using `sms:` deep links

## Setup

1) Create a Supabase project.

2) In the Supabase **SQL Editor**, paste the **entire** contents of `supabase/schema.sql` and click **Run**. (If you see errors about a missing table, make sure you’re using the latest file from this repo—the script creates tables first, then the RSVP summary view.)

3) Create a local env file:

```bash
cp .env.example .env.local
```

Fill in:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Notes

- No auth is implemented; the server uses the Supabase service role key. Keep this private and for local/demo use only.
