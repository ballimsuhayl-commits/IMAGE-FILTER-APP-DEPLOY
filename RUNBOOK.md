# Runbook

## If generation fails
- Check that `GOOGLE_API_KEY` is set on the deployment environment.
- Check the deployment logs for `/api/generate`.
- Confirm you have quota enabled for the Gemini API key.

## Health check
- Load the home page
- Upload any image
- Switch to "Char Lab" and click "Run Lab Generation"
