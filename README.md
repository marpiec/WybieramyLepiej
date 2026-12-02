# Wybieramy Lepiej

Strona oddolnej, ponadpartyjnej inicjatywy informacyjnej na rzecz **głosowania oceną 0–5** zamiast jednego krzyżyka – [wybieramylepiej.pl](https://wybieramylepiej.pl).

Kod strony jest otwarty: każdy może sprawdzić, co zbieramy i jak liczymy oceny.

## Jak to jest zbudowane

- **[Hugo](https://gohugo.io/)** – generator stron statycznych, bez bazy danych i bez frameworków JS.
- **Własny motyw** w `layouts/`, style w `static/css/style.css`, skrypty w `static/js/app.js`.
- **Czcionka Manrope** hostowana lokalnie (`static/fonts/`) – strona nie łączy się z Google Fonts ani innymi serwisami zewnętrznymi, więc nie potrzebuje banera ciasteczek.
- **Wdrożenie**: każdy push do gałęzi `main` buduje stronę w GitHub Actions i wysyła ją przez FTP na hosting OVH.

```
content/          treści podstron (Markdown + front matter) – tu edytujesz teksty
  _index.md         strona główna
  problem.md        wady obecnego systemu (podstrona „zły policjant”)
  jak-to-dziala.md  zasady, instrukcja na karcie, dane symulatora
  zalety.md         dziewięć zalet
  pytania.md        pytania i odpowiedzi
  ocen.md           „Oceń pomysł”, województwa, gotowe posty do kopiowania
data/zrodla.yaml  źródła danych i przepisów w stopce
layouts/          szablony HTML (baseof = nagłówek i stopka wspólne dla wszystkich stron)
static/           obrazki, czcionki, CSS, JS, .htaccess
hugo.toml         konfiguracja: adres, menu, e-mail, linki do FB i X, przełącznik licznika
```

## Edycja treści

Prawie wszystkie teksty są w plikach `content/*.md`. Listy (argumenty, pytania, posty) są w nagłówku pliku między liniami `---`, w formacie YAML. Zmień tekst, zapisz, zrób commit i push – strona zaktualizuje się sama w ciągu około minuty.

Wskazówki:
- teksty z cudzysłowami „…” trzymaj w podwójnych cudzysłowach YAML: `text: "…"`,
- w odpowiedziach i opisach działa Markdown, np. `**pogrubienie**`,
- nowa ilustracja: wrzuć plik `.webp` do `static/img/` i wpisz jego nazwę (bez rozszerzenia) w polu `img`.

## Uruchomienie lokalnie

```bash
# instalacja Hugo: https://gohugo.io/installation/ (lub: pip install hugo)
hugo server
# strona: http://localhost:1313
```

## Pierwsze wdrożenie na OVH – krok po kroku

1. **Włącz darmowy hosting** w panelu OVHcloud: *Web Cloud → Domeny → wybieramylepiej.pl → włącz darmowy hosting* ([instrukcja OVH](https://docs.ovhcloud.com/pl/guides/web-cloud/web-hosting/activate-start10m)). W pakiecie jest też skrzynka e-mail – załóż `kontakt@wybieramylepiej.pl` i ustaw przekierowanie na `wybieramylepiej@gmail.com`.
2. **Sprawdź dane FTP**: *Web Cloud → Hosting → (Twój hosting) → FTP-SSH*. Potrzebujesz adresu serwera (np. `ftp.clusterXXX.hosting.ovh.net`), loginu i hasła (hasło możesz tam zmienić).
3. **Dodaj sekrety w GitHubie**: repozytorium → *Settings → Secrets and variables → Actions → New repository secret*:
   - `FTP_SERVER` – adres serwera FTP,
   - `FTP_USERNAME` – login FTP,
   - `FTP_PASSWORD` – hasło FTP.
4. **Uruchom wdrożenie**: zakładka *Actions → Buduj i wdrażaj na OVH → Run workflow* (albo po prostu zrób push do `main`).
5. **Włącz HTTPS**: w panelu hostingu OVH aktywuj certyfikat SSL (Let's Encrypt) dla domeny. Gdy zadziała `https://wybieramylepiej.pl`, odkomentuj przekierowanie na HTTPS w `static/.htaccess`.

Jeśli krok wysyłki zgłasza błąd TLS, w `.github/workflows/deploy.yml` zmień `protocol: ftps` na `protocol: ftp`.

## Etapy

1. ✅ Strona z treściami, wdrożenie na OVH – licznik wyłączony (`[params.rating] enabled = false` w `hugo.toml`).
2. ⏳ Licznik „Oceń pomysł”: ocena 0–5, województwo, data i imię (tylko z białej listy imion z rejestru PESEL i za zgodą). Zapis przez funkcję w Supabase (UE) z weryfikacją Cloudflare Turnstile, honeypot, jedna ocena na przeglądarkę. Bez e-maila i bez adresów IP.
3. ⏳ Ogłoszenie na [Facebooku](https://www.facebook.com/people/Wybieramy-Lepiej/61577047956816/) i [X](https://x.com/wybieramylepiej).

## Zasady treści

- Krytykujemy **system**, nigdy konkretnych polityków ani partii.
- Prawdziwe wyniki wyborów pokazujemy wyłącznie jako fakty, ze źródłem. Symulacje – tylko na fikcyjnych kandydatach.
- Każda liczba i każdy przepis ma źródło w `data/zrodla.yaml`.

