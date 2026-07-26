const CHAT_ID = "-1004435833893";
const ALLOWED_ORIGIN = "https://smilarda.org.ua";

const SECURITY_HEADERS = {
  "X-Frame-Options": "SAMEORIGIN",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; " +
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; " +
    "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com; " +
    "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Non-API requests: pass through to the GitHub Pages origin, adding security headers.
    if (url.pathname !== "/api/lead") {
      const originResponse = await fetch(request);
      return withSecurityHeaders(originResponse);
    }

    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }
    const origin = request.headers.get("Origin") || "";
    if (origin && origin !== ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403 });
    }

    let text;
    try {
      const body = await request.json();
      text = body.text;
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    if (typeof text !== "string" || text.length === 0 || text.length > 4000) {
      return new Response("Bad request", { status: 400 });
    }

    const tgRes = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: CHAT_ID, text }),
      }
    );

    return new Response(JSON.stringify({ ok: tgRes.ok }), {
      status: tgRes.ok ? 200 : 502,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      },
    });
  },
};
