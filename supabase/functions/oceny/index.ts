// Wybieramy Lepiej – funkcja Edge licznika „Oceń pomysł”.
//
//   GET  /functions/v1/oceny  → statystyki (liczba, suma, rozkład 0–5, województwa, ostatnie oceny)
//   POST /functions/v1/oceny  → zapis lub zmiana oceny, odpowiedź: aktualne statystyki
//
// Zabezpieczenia: Cloudflare Turnstile (sekret TURNSTILE_SECRET), pułapka na boty (pole „hp”),
// jedna ocena na przeglądarkę (skrót SHA-256 losowego identyfikatora), walidacja danych,
// automatyczna moderacja imion (imiona z rejestru PESEL noszone przez ≥1000 osób).
// Adresów IP nie zapisujemy ani nie przekazujemy do Turnstile.
//
// Sekrety (Supabase → Edge Functions → Secrets):
//   TURNSTILE_SECRET  – klucz tajny z panelu Cloudflare Turnstile (wymagany)
//   ALLOWED_ORIGINS   – opcjonalnie, adresy stron rozdzielone przecinkami
// SUPABASE_DB_URL jest dostępny w funkcji automatycznie.

import postgres from "npm:postgres@3.4.5";
import imiona from "./imiona.json" with { type: "json" };

const WOJEWODZTWA = new Set([
  "dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie",
  "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie",
  "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie",
  "wielkopolskie", "zachodniopomorskie",
]);
// Popularne zdrobnienia, których nie ma w rejestrze PESEL (tam są tylko imiona urzędowe).
const ZDROBNIENIA = [
  "Ania", "Asia", "Basia", "Beata", "Dorotka", "Ewka", "Gosia", "Kasia", "Madzia", "Magda", "Marta", "Ola", "Ula",
  "Zosia", "Zuzia", "Hania", "Julka", "Wiktoria", "Agnieszka", "Iza", "Jola", "Ela", "Grażynka", "Halinka", "Krysia",
  "Tomek", "Bartek", "Wojtek", "Kuba", "Michał", "Marek", "Piotrek", "Krzysiek", "Staszek", "Antek", "Franek",
  "Jacek", "Jurek", "Józek", "Kazik", "Maciek", "Paweł", "Rysiek", "Zbyszek", "Wiesiek", "Mirek", "Darek",
  "Arek", "Irek", "Czarek", "Przemek", "Radek", "Sławek", "Jarek", "Grzesiek", "Łukasz", "Szymek", "Mati",
];
const DOZWOLONE_IMIONA = new Set([...(imiona as string[]), ...ZDROBNIENIA].map((i) => i.toLocaleUpperCase("pl-PL")));

const ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ??
  "https://wybieramylepiej.pl,https://www.wybieramylepiej.pl,http://localhost:1313")
  .split(",").map((s) => s.trim()).filter(Boolean);

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1, idle_timeout: 20 });

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(req: Request, status: number, body: unknown, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Imię do pokazania: tylko za zgodą i po moderacji. W innym przypadku null (nic nie zapisujemy). */
export function imieDoPokazania(imie: unknown, zgoda: unknown): string | null {
  if (zgoda !== true || typeof imie !== "string") return null;
  const t = imie.trim();
  if (!t || t.length > 30) return null;
  const upper = t.toLocaleUpperCase("pl-PL");
  if (!DOZWOLONE_IMIONA.has(upper)) return null;
  // Zapis: pierwsza litera wielka, reszta mała (np. „Anna”)
  const lower = upper.toLocaleLowerCase("pl-PL");
  return lower.charAt(0).toLocaleUpperCase("pl-PL") + lower.slice(1);
}

async function turnstileOk(token: unknown): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET");
  if (!secret || typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
  const data = await r.json().catch(() => ({}));
  return data.success === true;
}

async function statystyki() {
  const [{ s }] = await sql`select statystyki_ocen() as s`;
  return s;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });

  try {
    if (req.method === "GET") {
      return json(req, 200, await statystyki(), { "Cache-Control": "public, max-age=15" });
    }
    if (req.method !== "POST") return json(req, 405, { blad: "Metoda niedozwolona" });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json(req, 400, { blad: "Nieprawidłowe dane" });

    // Pułapka na boty: pole niewidoczne dla ludzi. Udajemy sukces, nic nie zapisujemy.
    if (typeof body.hp === "string" && body.hp.length > 0) return json(req, 200, await statystyki());

    const ocena = body.ocena;
    if (!Number.isInteger(ocena) || ocena < 0 || ocena > 5) return json(req, 400, { blad: "Ocena musi być liczbą od 0 do 5" });
    if (!WOJEWODZTWA.has(body.wojewodztwo)) return json(req, 400, { blad: "Wybierz województwo" });
    if (typeof body.przegladarka !== "string" || !/^[0-9a-f-]{32,64}$/i.test(body.przegladarka)) {
      return json(req, 400, { blad: "Brak identyfikatora przeglądarki" });
    }
    if (!(await turnstileOk(body.turnstile))) {
      return json(req, 403, { blad: "Nie udało się potwierdzić, że nie jesteś botem. Odśwież stronę i spróbuj ponownie." });
    }

    const przegladarka = await sha256(body.przegladarka.toLowerCase());
    const imie = imieDoPokazania(body.imie, body.pokazImie);
    const [{ s }] = await sql`select zapisz_ocene(${przegladarka}, ${ocena}, ${body.wojewodztwo}, ${imie}) as s`;
    return json(req, 200, s);
  } catch (e) {
    console.error("oceny:", e instanceof Error ? e.message : e);
    return json(req, 500, { blad: "Coś poszło nie tak. Spróbuj ponownie za chwilę." });
  }
});
