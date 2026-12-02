---
title: "Jak to działa"
layout: "jak-to-dziala"
description: "Głosowanie oceną: oceniasz każdego kandydata od 0 do 5, wygrywa ten, kto zbierze najwięcej punktów. Zobacz kartę, zasady liczenia i symulator."
kicker: "Jak to działa"
heading: "Oceniasz każdego kandydata od 0 do 5. Wygrywa ten, kto zbierze najwięcej punktów."
lead: "Głosowanie oceną (ang. score voting) to metoda, w której zamiast wybierać jednego faworyta wyrażasz zdanie o wszystkich: kogo popierasz najmocniej, kogo mniej, a kogo wcale."

steps:
  - { title: "Oceniasz.", text: "Przy każdym nazwisku zaznaczasz liczbę od 0 (brak poparcia) do 5 (pełne poparcie). Możesz dać „5” kilku osobom." }
  - { title: "Sumujemy.", text: "Komisja dodaje punkty, które każdy kandydat dostał od wszystkich wyborców." }
  - { title: "Wygrywa najwyżej oceniony.", text: "Kandydat z największą sumą punktów zostaje wybrany – w jednej turze." }

instruction:
  - "Przy każdym kandydacie postaw znak „X” w jednej kratce z liczbą od 0 do 5 – im wyższa liczba, tym większe poparcie."
  - "W każdym wierszu zaznacz najwyżej jedną kratkę. Jeśli zaznaczysz więcej, ocena tego kandydata nie zostanie policzona."
  - "Możesz ocenić wszystkich kandydatów, tylko niektórych albo żadnego. Wiersz bez znaku oznacza 0 punktów."
  - "Znak „X” to co najmniej dwie linie przecinające się wewnątrz kratki."

# Opisy kolejnych ocen 0–5 na wzorze karty
scale: ["nie popieram", "raczej nie", "neutralnie", "raczej tak", "popieram", "bardzo popieram"]

simulator:
  title: "Symulator: te same poglądy, dwa różne wyniki"
  lead: "Wyobraź sobie 100 wyborców w czterech grupach. Każda grupa ma swojego faworyta, ale różnie ocenia pozostałych. Przesuń suwaki i zobacz, kto wygrywa przy jednym krzyżyku, a kto przy ocenach."
  # Grupa i-ta ma za faworyta kandydata i-tego (A, B, C, D). ratings = oceny dla A, B, C, D.
  groups:
    - { name: "Zwolennicy A", size: 38, ratings: [5, 0, 3, 1] }
    - { name: "Zwolennicy B", size: 33, ratings: [0, 5, 3, 2] }
    - { name: "Zwolennicy C", size: 17, ratings: [1, 2, 5, 3] }
    - { name: "Zwolennicy D", size: 12, ratings: [0, 1, 4, 5] }

ranking:
  title: "Czym to się różni od rankingu?"
  text: "W głosowaniu rankingowym ustawiasz kandydatów w kolejce, a liczenie odbywa się w kilku rundach eliminacji. W głosowaniu oceną każdy kandydat dostaje własną, niezależną ocenę, a wynik to zwykła suma – łatwa do policzenia w komisji i do sprawdzenia przez każdego."
---

Dzięki temu Twój głos pokazuje stopień poparcia, a nie tylko „tak” albo „nie”. Możesz uczciwie docenić faworyta, nawet jeśli ma małe szanse, i jednocześnie wesprzeć kogoś, kogo uważasz za rozsądny kompromis.
