# HoDoWo web

The public landing page is built with Next.js and reads its live marketplace
items, in-stock listing and brand counts, and configured currency from the
HoDoWo FastAPI backend at `GET /api/public/home`. It does not ship demo
listings, prices, ratings, or marketplace totals.

## Run locally

Start the backend using the instructions in `../Backend/README.md`, then:

```powershell
cd Web
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. Set `HODOWO_BACKEND_URL` in `.env.local` if the
backend is running at a different address. The page fetches marketplace data
on the server for each request; if the backend is unavailable, the page says
so instead of substituting sample data.

Run `npm run lint` and `npm run build` to validate the web app.
