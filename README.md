# Contacts + Events + SMS demo

Single-user demo app for:
- Contacts + groups
- Events
- Invites + manual RSVP tracking
- SMS templates with placeholders
- Phone-first sending via native Messages using `sms:` deep links

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Data is stored in a local SQLite file at `data/app.db` (created on first run). To
reset, stop the server and delete the `data/` directory. Set `SQLITE_PATH` to
override the location.

## Notes

- No auth is implemented; intended for local/demo use only.
