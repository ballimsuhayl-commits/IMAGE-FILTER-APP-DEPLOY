# Architecture

- Next.js App Router UI in `app/page.tsx`
- Server route for image generation in `app/api/generate/route.ts`
- Client sends data URLs to the server route; server calls Gemini and returns an image data URL.
