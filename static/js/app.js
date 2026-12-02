/* Wybieramy Lepiej – skrypty strony. Każdy moduł uruchamia się tylko,
   jeśli na danej podstronie jest jego element. Bez zależności zewnętrznych. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pl = (n, d = 2) => n.toFixed(d).replace('.', ',');

  /* ---------- Karta do głosowania w nagłówku strony głównej ---------- */
  const hb = $('#hb');
  if (hb) {
    const names = $$('.row .nm', hb).map(n => n.firstChild.textContent.trim());
    const vote = names.map(() => null);
    const sum = $('#hsum');
    hb.addEventListener('click', e => {
      const b = e.target.closest('.box'); if (!b) return;
      const c = +b.dataset.c, n = +b.dataset.n;
      vote[c] = vote[c] === n ? null : n;
      $$(`.box[data-c="${c}"]`, hb).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.n === vote[c])));
      const g = vote.map(v => v ?? 0), sup = g.filter(v => v >= 3).length;
      if (vote.every(v => v === null)) { sum.textContent = 'Nie musisz wybierać „mniejszego zła”. Oceń każdego tak, jak naprawdę uważasz.'; return; }
      sum.textContent = `Twój głos: ${names.map((nm, i) => nm.split(' ').pop() + ' = ' + g[i]).join(', ')}. ` +
        (sup > 1 ? 'Popierasz kilku kandydatów naraz – i każdy z nich dostaje Twoje punkty.'
          : sup === 1 ? 'Jeden wyraźny faworyt, a reszta dostaje dokładnie tyle, ile uważasz.'
          : 'Nikogo nie popierasz mocno – to też jest ważna informacja.');
    });
  }

  /* ---------- Symulator: krzyżyk vs ocena (dane z front matter) ---------- */
  const sim = $('#sim');
  if (sim) {
    const G = JSON.parse(sim.dataset.groups);
    const C = ['A', 'B', 'C', 'D'];
    const gEl = $('#groups');
    gEl.innerHTML = G.map((g, i) => `<div class="grp"><label for="g${i}">${g.name}<span id="gv${i}">${g.size} osób</span></label><input type="range" id="g${i}" min="0" max="60" value="${g.size}" data-i="${i}"><div class="r">Ich oceny: ${C.map((c, j) => c + ' = ' + g.ratings[j]).join(' · ')}</div></div>`).join('');
    const bar = (lab, val, max, txt, win, sc) => `<div class="b${win ? ' win' : ''}${sc ? ' sc' : ''}"><span>Kandydat ${lab}</span><div class="t"><div class="f" style="width:${max ? val / max * 100 : 0}%"></div></div><span class="v">${txt}</span></div>`;
    const run = () => {
      const tot = G.reduce((a, g) => a + g.size, 0) || 1;
      const x = C.map((c, j) => G[j].size);
      const sc = C.map((c, j) => G.reduce((a, g) => a + g.size * g.ratings[j], 0) / tot);
      const xw = x.indexOf(Math.max(...x)), sw = sc.indexOf(Math.max(...sc)), xm = Math.max(...x);
      $('#bx').innerHTML = C.map((c, j) => bar(c, x[j], xm, Math.round(x[j] / tot * 100) + '%', j === xw, false)).join('');
      $('#bs').innerHTML = C.map((c, j) => bar(c, sc[j], 5, pl(sc[j]), j === sw, true)).join('');
      const low = G.reduce((a, g) => a + (g.ratings[xw] <= 1 ? g.size : 0), 0);
      $('#verdict').innerHTML = xw === sw
        ? `Tym razem oba systemy wskazują kandydata ${C[sw]}. Ale ocena mówi więcej: średnio dostał ${pl(sc[sw])} na 5 możliwych.`
        : `Przy jednym krzyżyku wygrywa <b>kandydat ${C[xw]}</b>, choć ${Math.round(low / tot * 100)}% wyborców ocenia go na 0 lub 1. Przy ocenach wygrywa <b>kandydat ${C[sw]}</b> – akceptowany przez wszystkie grupy.`;
    };
    gEl.addEventListener('input', e => {
      const i = e.target.dataset.i; if (i === undefined) return;
      G[i].size = +e.target.value; $('#gv' + i).textContent = G[i].size + ' osób'; run();
    });
    run();
  }

  /* ---------- Karta „Oceń pomysł” ---------- */
  const rf = $('#rform');
  if (rf) {
    let sel = null;
    const rb = $('#rboxes'), out = $('#rout');
    rb.addEventListener('click', e => {
      const b = e.target.closest('.box'); if (!b) return;
      sel = +b.dataset.n;
      $$('.box', rb).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.n === sel)));
    });
    const say = html => { out.innerHTML = `<div class="ok">${html}</div>`; };
    rf.addEventListener('submit', e => {
      e.preventDefault();
      if ($('#r-hp').value) return;                       // pułapka na boty
      if (sel === null) return say('Wybierz ocenę od 0 do 5.');
      if (!$('#r-woj').value) return say('Wybierz województwo.');
      if (rf.dataset.enabled !== 'true') {
        return say(`<b>Dziękujemy za próbę!</b> Twoja ocena: ${sel}.<br><span style="font-size:13px">Ocenianie ruszy wkrótce – ta ocena nie została zapisana.</span>`);
      }
      // Etap 2: wysyłka do funkcji Supabase (Turnstile + zapis) i odświeżenie wyników.
      say('Licznik jest w przygotowaniu.');
    });
  }

  /* ---------- Kopiowanie gotowych tekstów ---------- */
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const txt = document.getElementById(b.dataset.copy).innerText;
    try { await navigator.clipboard.writeText(txt); b.textContent = 'Skopiowano'; }
    catch { b.textContent = 'Zaznacz i skopiuj ręcznie'; }
    setTimeout(() => { b.textContent = 'Kopiuj tekst'; }, 2000);
  });
})();
