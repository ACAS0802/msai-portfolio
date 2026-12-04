// Serves my page at the same kind of address it has on the class site,
// /students/araceli-castillo/, so index.html works without any change and the
// class Feedback button can recognise the page.

const CLASS_SITE = "https://rodolfocapdevilla-au.github.io/msai-portfolio/";
const BASE = "/students/araceli-castillo/";

// The only files of mine that can be served: public name -> uploaded file.
const PAGE_FILES = {
  "": "/",
  "index.html": "/",
  "photo.jpg": "/photo.jpg",
  "resume.pdf": "/resume.pdf",
};

// Files my page borrows from the class site.
const SHARED_FILES = ["style.css", "feedback.js", "placeholder.jpg"];

// Contact form boxes: name in the form, name shown to people, longest allowed.
const FIELDS = [
  ["nombre", "Nombre", 100],
  ["correo", "Correo", 200],
  ["mensaje", "Mensaje", 5000],
];
const TRAP = "no_llenar"; // hidden box that only robots fill

const FAILED = "Algo salió mal. Inténtalo de nuevo.";
// Shown where the form was, after a message is sent.
const THANKS = `<h2 id="contacto">Escríbeme</h2>
<p role="status">¡Gracias! Tu mensaje fue enviado.</p>`;

// A short answer page. It never repeats what the visitor typed.
function answer(status, text) {
  return new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Contacto</title><link rel="stylesheet" href="/assets/style.css">
<body style="padding:32px"><p>${text}</p><p><a href="${BASE}#contacto">Volver a mi página</a></p>`,
    { status, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

// Checks a message and emails it to me. Nothing is saved.
async function contact(request, env) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return answer(400, FAILED);
  }

  if ((form.get(TRAP) ?? "") !== "") {
    return answer(400, "Mensaje rechazado.");
  }

  for (const [key, label, max] of FIELDS) {
    const value = form.get(key);
    if (typeof value !== "string" || value.trim() === "") {
      return answer(400, `Mensaje rechazado: la casilla "${label}" está vacía.`);
    }
    // A line break counts as one character; so does an emoji.
    if ([...value.replace(/\r\n/g, "\n")].length > max) {
      return answer(400, `Mensaje rechazado: "${label}" pasa de ${max} caracteres.`);
    }
  }

  try {
    await send(env, form);
  } catch (error) {
    // Only the reason goes to the log, never what the visitor typed.
    console.error("Email not sent:", error.message);
    return answer(502, FAILED);
  }

  // Back to my page; reloading it does not send the message again.
  return Response.redirect(new URL(BASE + "?enviado=1#contacto", request.url), 303);
}

// Plain text email through Resend. The recipient only ever comes from the
// CONTACT_TO secret; the visitor's address is used just for Reply-To.
async function send(env, form) {
  if (!env.RESEND_API_KEY || !env.CONTACT_TO) throw new Error("missing secret");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: "onboarding@resend.dev",
      to: [env.CONTACT_TO],
      reply_to: form.get("correo").trim(),
      subject: "Mensaje desde mi página",
      text: `Nombre: ${form.get("nombre")}\nCorreo: ${form.get("correo")}\n\n${form.get("mensaje")}`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Resend answered " + response.status);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname === BASE + "contact") {
      return contact(request, env);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }

    // Short addresses lead to the page. The ?key=... part is kept.
    if (url.pathname === "/" || url.pathname === BASE.slice(0, -1)) {
      return Response.redirect(url.origin + BASE + url.search, 302);
    }

    const shared = SHARED_FILES.find((name) => url.pathname === "/assets/" + name);
    if (shared) {
      return fetch(CLASS_SITE + "assets/" + shared, { method: request.method });
    }

    if (url.pathname.startsWith(BASE)) {
      const name = url.pathname.slice(BASE.length);
      if (Object.hasOwn(PAGE_FILES, name)) {
        const file = await env.ASSETS.fetch(
          new Request(new URL(PAGE_FILES[name], url), { method: request.method })
        );
        if (PAGE_FILES[name] !== "/" || file.status !== 200) return file;

        // "All students" must go to the class site, not back to my own page.
        // Blocks between class-only markers are removed here. Contact forms and
        // chat boxes sit inside <template data-cloudflare-only>, which the class
        // site never shows; here the wrapper is taken off so they appear.
        let html = (await file.text())
          .replace('href="../../"', `href="${CLASS_SITE}"`)
          .replace(/<!-- class-only:start[\s\S]*?<!-- class-only:end -->/g, "")
          .replace(/<template data-cloudflare-only>([\s\S]*?)<\/template>/g, "$1");
        if (url.searchParams.get("enviado") === "1") {
          html = html.replace(/<h2 id="contacto">[\s\S]*?<\/form>/, THANKS);
        }
        return new Response(html, {
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }
    }

    return new Response("Not found", { status: 404 });
  },
};
