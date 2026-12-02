// This code runs only when a request does not match a file in my folder.
// My page loads ../../assets/style.css and ../../assets/feedback.js.
// On my workers.dev address the browser asks for /assets/style.css and
// /assets/feedback.js, so I fetch those two from the class site.

const CLASS_ASSETS = "https://rodolfocapdevilla-au.github.io/msai-portfolio/assets/";
const SHARED_FILES = ["style.css", "feedback.js"];

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const file = url.pathname.replace(/^\/assets\//, "");

    if (url.pathname.startsWith("/assets/") && SHARED_FILES.includes(file)) {
      const response = await fetch(CLASS_ASSETS + file);
      return new Response(response.body, response);
    }

    return new Response("Not found", { status: 404 });
  },
};
