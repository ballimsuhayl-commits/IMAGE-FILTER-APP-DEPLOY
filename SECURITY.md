# Security Notes

- Do **not** put API keys in frontend code.
- Set `GOOGLE_API_KEY` (or `GOOGLE_GENERATIVE_AI_API_KEY`) as an environment variable on your host (Vercel).
- The `/api/generate` endpoint validates input size and count to reduce abuse.
