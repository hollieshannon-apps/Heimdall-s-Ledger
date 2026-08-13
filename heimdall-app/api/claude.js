// Server-side proxy to the Anthropic API. Runs on Vercel, never in the browser.
// The app's two AI features (pantry photo scan, "ask the skald") both call
// fetch("/api/claude", { ...same body shape as the Anthropic Messages API... }).
// This function just forwards that body to Anthropic with the real API key attached
// — the key lives only in this server-side environment variable, never in the
// client bundle, so it can't be read out of the deployed site.
//
// Set ANTHROPIC_API_KEY in your Vercel project's environment variables (Settings →
// Environment Variables). Do NOT prefix it with VITE_ — that prefix tells Vite to
// inline the value into the public client bundle, which would defeat the point.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY. Set it in the Vercel project's environment variables and redeploy." });
    return;
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(req.body),
    });
    const data = await upstream.json();
    res.status(upstream.status).json(data);
  } catch (err) {
    res.status(502).json({ error: "Could not reach Anthropic's API: " + String(err && err.message ? err.message : err) });
  }
}
