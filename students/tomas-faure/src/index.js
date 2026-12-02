// Files my page asks for from the class site (../../assets/ becomes /assets/ here).
const CLASS_ASSETS = "https://rodolfocapdevilla-au.github.io/msai-portfolio/assets/";
const ALLOWED = ["style.css", "feedback.js"];

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "GET" || request.method === "HEAD") {
      for (const name of ALLOWED) {
        if (url.pathname === "/assets/" + name) {
          return fetch(CLASS_ASSETS + name);
        }
      }
    }

    // Everything else is not available for now.
    return new Response("Not found", { status: 404 });
  },
};
