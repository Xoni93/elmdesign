/**
 * Protection de l'espace privé /admin (Cloudflare Pages Functions).
 * Le serveur demande un identifiant et un mot de passe AVANT d'envoyer quoi que ce soit.
 *
 * Réglage (une seule fois) dans Cloudflare : Workers & Pages > projet du site > Paramètres >
 * Variables et secrets, pour Production ET Aperçu :
 *   ADMIN_USER     = ton identifiant
 *   ADMIN_PASSWORD = ton mot de passe (type « Secret »)
 * Le mot de passe n'est jamais écrit dans le code ni sur GitHub.
 * Si ces variables manquent, l'accès est refusé (la page reste fermée par défaut).
 */
const REALM = "ELM Design - Espace prive";

function refuse(message, status = 401) {
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  };
  if (status === 401) headers["WWW-Authenticate"] = `Basic realm="${REALM}", charset="UTF-8"`;
  return new Response(message, { status, headers });
}

// Comparaison en temps constant (n'indique pas, par sa durée, combien de caractères sont justes)
async function egal(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const user = env.ADMIN_USER, pass = env.ADMIN_PASSWORD;
  if (!user || !pass) return refuse("Espace privé non configuré.", 503);

  const auth = request.headers.get("Authorization") || "";
  if (!auth.startsWith("Basic ")) return refuse("Identification requise.");

  let decoded = "";
  try {
    decoded = new TextDecoder().decode(Uint8Array.from(atob(auth.slice(6)), (c) => c.charCodeAt(0)));
  } catch {
    return refuse("Identification requise.");
  }
  const sep = decoded.indexOf(":");
  const u = sep >= 0 ? decoded.slice(0, sep) : "", p = sep >= 0 ? decoded.slice(sep + 1) : "";
  const ok = (await egal(u, user)) & (await egal(p, pass));
  if (!ok) return refuse("Identifiant ou mot de passe incorrect.");

  const response = await next();
  const res = new Response(response.body, response);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return res;
}
