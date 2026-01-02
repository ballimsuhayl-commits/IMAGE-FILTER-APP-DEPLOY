# The Grid Portrait — Deployable Build

This is a deploy-ready Next.js app built from your provided `CHARACTER APP FILTER.tsx` UI.

## Deploy (click-only, Vercel)
1. Create a GitHub repo and upload this folder.
2. Import the repo into Vercel.
3. Set an environment variable in Vercel:
   - `GOOGLE_API_KEY` (recommended) or `GOOGLE_GENERATIVE_AI_API_KEY`
4. Deploy.

## Local run
- Copy `.env.example` to `.env.local` and add your key.
- `npm install`
- `npm run dev`

## API
- `POST /api/generate`
  - Body: `{ "prompt": "...", "images": ["data:image/png;base64,...", ...] }`
  - Returns: `{ "url": "data:image/png;base64,..." }`


## Quality checks

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

CI is included via GitHub Actions (`.github/workflows/ci.yml`).
