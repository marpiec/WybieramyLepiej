# Wybieramy Lepiej

Strona oddolnej, niezależnej inicjatywy informacyjnej na rzecz **głosowania oceną 0–5** zamiast jednego krzyżyka – [wybieramylepiej.pl](https://wybieramylepiej.pl).

Kod strony jest otwarty: każdy może sprawdzić, co zbieramy i jak liczymy oceny.

## Jak to jest zbudowane

- **[Hugo](https://gohugo.io/)** – generator stron statycznych, bez bazy danych i bez frameworków JS.
- **Własny motyw** w `layouts/`, style w `assets/css/style.css`, skrypty w `assets/js/app.js` (Hugo dodaje do nazw plików skrót zawartości, więc po każdej zmianie przeglądarki pobierają nową wersję).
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
assets/           CSS i JS (przetwarzane przez Hugo)
static/           obrazki, czcionki, .htaccess
hugo.toml         konfiguracja: adres, menu, e-mail, linki do FB i X, przełącznik licznika
supabase/         licznik „Oceń pomysł”: schemat bazy (migrations/) i funkcja Edge (functions/oceny/)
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
5. **HTTPS**: certyfikat SSL (Let's Encrypt) aktywuje się w panelu hostingu OVH. Przekierowanie z http na https jest w `static/.htaccess`.

Darmowy hosting OVH nie obsługuje szyfrowanego FTPS, dlatego wdrożenie używa zwykłego FTP. Ustaw unikalne hasło FTP i zmieniaj je co jakiś czas (w panelu OVH i w sekrecie `FTP_PASSWORD`).

## Licznik „Oceń pomysł” – uruchomienie

Licznik działa tak: strona wysyła ocenę do funkcji Edge w Supabase, funkcja sprawdza token Cloudflare Turnstile i dane, a potem zapisuje ocenę w bazie Postgres. Z przeglądarki nie ma bezpośredniego dostępu do tabeli.

**Co zapisujemy:** ocenę 0–5, województwo, daty, imię (tylko za zgodą i po automatycznej moderacji) oraz skrót SHA-256 losowego identyfikatora przeglądarki (żeby można było zmienić ocenę). Nie zapisujemy e-maili ani adresów IP.

**Moderacja imion:** pokazujemy tylko imiona z rejestru PESEL noszone przez co najmniej 1000 osób (dane.gov.pl, stan na 20.01.2026, plik `supabase/functions/oceny/imiona.json`) oraz popularne zdrobnienia (lista `ZDROBNIENIA` w `index.ts`). Inne imiona nie są zapisywane – ocena liczy się bez imienia. Na stronie nie opisujemy tego mechanizmu wprost, tylko informujemy, że lista jest moderowana automatycznie.

### Krok po kroku

1. **Supabase** – załóż darmowy projekt na [supabase.com](https://supabase.com), region *Central EU (Frankfurt)*.
2. **Baza** – w projekcie otwórz *SQL Editor*, wklej całą zawartość `supabase/migrations/20261203120000_oceny.sql` i kliknij *Run*.
3. **Cloudflare Turnstile** – na darmowym koncie Cloudflare: *Turnstile → Add widget*, hostname `wybieramylepiej.pl`, tryb *Managed*. Zapisz **Site Key** (publiczny) i **Secret Key** (tajny).
4. **Sekret funkcji** – w Supabase: *Edge Functions → Secrets* dodaj `TURNSTILE_SECRET` = Secret Key z Turnstile.
5. **Wdrożenie funkcji** przez GitHub Actions:
   - w Supabase: *Account → Access Tokens* utwórz token,
   - w GitHubie: *Settings → Secrets and variables → Actions*:
     - zakładka *Secrets*: `SUPABASE_ACCESS_TOKEN` = ten token,
     - zakładka *Variables*: `SUPABASE_PROJECT_REF` = identyfikator projektu (*Project Settings → General → Project ID*),
   - *Actions → Wdrażaj funkcję Supabase → Run workflow*. Funkcja wdraża się też sama przy każdej zmianie w `supabase/functions/`.
   - Alternatywnie z komputera: `supabase functions deploy oceny --remote=<ID> --no-verify-jwt`.
6. **Włączenie na stronie** – w `hugo.toml`:
   ```toml
   [params.rating]
     enabled = true
     endpoint = "https://<ID-projektu>.supabase.co/functions/v1/oceny"
     turnstileSiteKey = "<Site Key z Turnstile>"
   ```
   Commit i push – strona przebuduje się sama.
7. **Sprawdzenie** – otwórz `https://<ID-projektu>.supabase.co/functions/v1/oceny` w przeglądarce: powinien pojawić się JSON ze statystykami. Potem oceń pomysł na stronie.

Do testów lokalnych Cloudflare udostępnia klucze, które zawsze przechodzą weryfikację: Site Key `1x00000000000000000000AA`, Secret Key `1x0000000000000000000000000000000AA`. Nie używaj ich na stronie produkcyjnej.

**Uwaga:** darmowe projekty Supabase mogą zostać wstrzymane po dłuższym okresie bez aktywności – sprawdź aktualne zasady w panelu Supabase. Gdy strona jest regularnie odwiedzana, funkcja co chwilę odpytuje bazę.

## Etapy

1. ✅ Strona z treściami, wdrożenie na OVH.
2. ✅ Licznik „Oceń pomysł” – kod gotowy, do uruchomienia wg instrukcji wyżej (`[params.rating] enabled = true` w `hugo.toml`).
3. ⏳ Ogłoszenie na [Facebooku](https://www.facebook.com/people/Wybieramy-Lepiej/61577047956816/) i [X](https://x.com/wybieramylepiej).

## Zasady treści

- Krytykujemy **system**, nigdy konkretnych polityków ani partii.
- Prawdziwe wyniki wyborów pokazujemy wyłącznie jako fakty, ze źródłem. Symulacje – tylko na fikcyjnych kandydatach.
- Każda liczba i każdy przepis ma źródło w `data/zrodla.yaml`.

