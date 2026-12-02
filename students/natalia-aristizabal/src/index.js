// Runs only when no file in my folder matches the request.
// My page links ../../assets/style.css and ../../assets/feedback.js, which on
// Cloudflare arrive here as /assets/style.css and /assets/feedback.js.
// Those two come from the class site; everything else is 404 for now.

const CLASS_ASSETS = "https://rodolfocapdevilla-au.github.io/msai-portfolio/assets/";
const SHARED_FILES = new Set(["style.css", "feedback.js"]);

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/assets\/([^/]+)$/);
    const isRead = request.method === "GET" || request.method === "HEAD";

    if (match && SHARED_FILES.has(match[1]) && isRead) {
      const upstream = await fetch(CLASS_ASSETS + match[1], { method: request.method });
      return new Response(upstream.body, {
        status: upstream.status,
        headers: upstream.headers,
      });
    }

    return new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};
