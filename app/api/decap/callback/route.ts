// Step 2 of the admin sign-in: GitHub sends the person back here. We swap
// the one-time code for an access token and hand it to the admin page
// using Decap CMS's popup message format.
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function reply(status: "success" | "error", content: object) {
  const message = `authorization:github:${status}:${JSON.stringify(content)}`;
  const html = `<!doctype html><html><body><script>
(function () {
  var message = ${JSON.stringify(message)};
  function receive(e) {
    if (e.origin !== window.location.origin) return;
    window.opener.postMessage(message, e.origin);
    window.removeEventListener("message", receive, false);
  }
  window.addEventListener("message", receive, false);
  window.opener && window.opener.postMessage("authorizing:github", window.location.origin);
})();
</script><p>Signing you in… you can close this window if it stays open.</p></body></html>`;

  const response = new NextResponse(html, {
    status: status === "success" ? 200 : 400,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
  response.cookies.delete({ name: "decap_oauth_state", path: "/api/decap" });
  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expected = request.cookies.get("decap_oauth_state")?.value;

  if (!code || !state || !expected || state !== expected) {
    return reply("error", { message: "Sign-in expired or was tampered with. Please try again." });
  }

  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return reply("error", { message: "Admin sign-in is not set up on the server." });
  }

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: new URL("/api/decap/callback", request.nextUrl.origin).toString(),
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };

  if (!data.access_token) {
    return reply("error", { message: data.error_description || "GitHub did not return a token." });
  }
  return reply("success", { token: data.access_token, provider: "github" });
}
