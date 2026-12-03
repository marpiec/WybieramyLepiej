-- Wybieramy Lepiej – licznik „Oceń pomysł”.
-- Uruchom raz w Supabase: SQL Editor → wklej całość → Run.
--
-- Co przechowujemy: ocenę 0–5, województwo, daty oraz imię wyłącznie za zgodą
-- (i tylko jeśli przeszło automatyczną moderację w funkcji Edge).
-- Nie przechowujemy e-maili ani adresów IP. Kolumna „przegladarka” to skrót SHA-256
-- losowego identyfikatora z przeglądarki – pozwala zmienić własną ocenę.

create table if not exists public.oceny (
  id           bigint generated always as identity primary key,
  przegladarka text        not null unique check (przegladarka ~ '^[0-9a-f]{64}$'),
  ocena        smallint    not null check (ocena between 0 and 5),
  wojewodztwo  text        not null check (wojewodztwo in (
                 'dolnośląskie','kujawsko-pomorskie','lubelskie','lubuskie','łódzkie',
                 'małopolskie','mazowieckie','opolskie','podkarpackie','podlaskie',
                 'pomorskie','śląskie','świętokrzyskie','warmińsko-mazurskie',
                 'wielkopolskie','zachodniopomorskie')),
  imie         text        check (imie is null or char_length(imie) between 2 and 30),
  utworzono    timestamptz not null default now(),
  zmieniono    timestamptz not null default now()
);

-- Dostęp tylko przez funkcję Edge (połączenie serwerowe). Z przeglądarki – nic.
alter table public.oceny enable row level security;
revoke all on table public.oceny from anon, authenticated;

create index if not exists oceny_zmieniono_idx on public.oceny (zmieniono desc);

-- Statystyki publiczne: liczba, suma, rozkład 0–5, województwa, 6 ostatnich ocen.
create or replace function public.statystyki_ocen()
returns jsonb
language sql
stable
set search_path = public
as $$
  select jsonb_build_object(
    'liczba', (select count(*) from oceny),
    'suma',   (select coalesce(sum(ocena), 0) from oceny),
    'rozklad', (
      select jsonb_agg(coalesce(x.n, 0) order by g.o)
      from generate_series(0, 5) as g(o)
      left join (select ocena, count(*) as n from oceny group by ocena) x on x.ocena = g.o
    ),
    'wojewodztwa', (
      select coalesce(jsonb_object_agg(wojewodztwo, n), '{}'::jsonb)
      from (select wojewodztwo, count(*) as n from oceny group by wojewodztwo) w
    ),
    'ostatnie', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'imie', t.imie, 'wojewodztwo', t.wojewodztwo, 'ocena', t.ocena, 'kiedy', t.zmieniono
             ) order by t.zmieniono desc), '[]'::jsonb)
      from (select imie, wojewodztwo, ocena, zmieniono from oceny order by zmieniono desc limit 6) t
    )
  );
$$;

-- Zapis lub zmiana oceny (jedna ocena na przeglądarkę).
create or replace function public.zapisz_ocene(p_przegladarka text, p_ocena int, p_wojewodztwo text, p_imie text)
returns jsonb
language sql
volatile
set search_path = public
as $$
  insert into oceny (przegladarka, ocena, wojewodztwo, imie)
  values (p_przegladarka, p_ocena, p_wojewodztwo, p_imie)
  on conflict (przegladarka) do update
    set ocena = excluded.ocena,
        wojewodztwo = excluded.wojewodztwo,
        imie = excluded.imie,
        zmieniono = now();
  select statystyki_ocen();
$$;

revoke all on function public.statystyki_ocen() from public, anon, authenticated;
revoke all on function public.zapisz_ocene(text, int, text, text) from public, anon, authenticated;
