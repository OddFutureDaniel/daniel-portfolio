// Step 1 of the admin sign-in: send the person to GitHub to approve access.
// Needs a GitHub OAuth app whose callback URL is
// https://thirdline.uk/api/decap/callback, with its ID and secret in the
// Vercel environment variables GITHUB_OAUTH_CLIENT_ID and
// GITHUB_OAUTH_CLIENT_SECRET.
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID;
  if (!clientId) {
    return new NextResponse("Admin sign-in is not set up: GITHUB_OAUTH_CLIENT_ID is missing.", {
      status: 500,
    });
  }

  const state = randomBytes(16).toString("hex");
  const redirectUri = new URL("/api/decap/callback", request.nextUrl.origin).toString();
  const scope = request.nextUrl.searchParams.get("scope") || "repo";

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("scope", scope);
  authorize.searchParams.set("state", state);

  const response = NextResponse.redirect(authorize);
  response.cookies.set("decap_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/api/decap",
    maxAge: 600,
  });
  return response;
}
