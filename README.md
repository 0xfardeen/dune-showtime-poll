# Dune: Part Three Showtime Poll

A small Next.js voting site for Vercel. Anyone with the link can enter a name, pick 2 or 3 days from a 14-day calendar, with up to 2 showtimes per day, and see a live ranking.

Default showtimes:

- 11:20 AM
- 3:15 PM
- 7:00 PM

To change them, edit `TIMES` in both `app/page.js` and `app/api/vote/route.js`.

## Deploy on Vercel

1. Create a free Upstash Redis database.
2. Copy its REST URL and REST token.
3. Upload this folder to a GitHub repository, or import the folder into Vercel.
4. In Vercel, open Project Settings > Environment Variables and add:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - Optional: `POLL_ID` with a new value whenever you want a fresh poll.
5. Deploy.

Without Upstash, the site still runs with temporary in-memory storage. That is only for local testing because votes can disappear when the server restarts.

## Local run

```bash
npm install
npm run dev
```

Then open http://localhost:3000.
