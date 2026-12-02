// Worker for Anastacia Barragan's page.
//
// The page itself and its own files (photo, CV, pictures) are served straight
// from this folder by Cloudflare's assets feature, so this code never sees them.
//
// The page also loads two shared files from the class site:
//   ../../assets/style.css and ../../assets/feedback.js
// On this site those requests arrive as /assets/style.css and /assets/feedback.js.
// When they are asked for, fetch them from the class site. Everything else is 404.

const CLASS_ASSETS = "https://rodolfocapdevilla-au.github.io/msai-portfolio/assets/";
const SHARED_FILES = new Set(["style.css", "feedback.js"]);

function notFound() {
  return new Response("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return notFound();
    }

    const { pathname } = new URL(request.url);
    const match = pathname.match(/^\/assets\/([^/]+)$/);
    if (!match || !SHARED_FILES.has(match[1])) {
      return notFound();
    }

    let upstream;
    try {
      upstream = await fetch(CLASS_ASSETS + match[1], { method: request.method });
    } catch (error) {
      return new Response("Could not reach the class site", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    if (!upstream.ok) {
      return notFound();
    }

    const headers = new Headers();
    headers.set(
      "content-type",
      upstream.headers.get("content-type") || "application/octet-stream"
    );
    headers.set("cache-control", "public, max-age=300");
    return new Response(request.method === "HEAD" ? null : upstream.body, {
      status: 200,
      headers,
    });
  },
};
