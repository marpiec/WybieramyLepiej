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

  /* ---------- Licznik „Oceń pomysł” ---------- */
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, few, many) => n === 1 ? one : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? few : many;
  const fmt = n => n.toLocaleString('pl-PL');
  const ago = iso => {
    const m = Math.max(0, Math.round((Date.now() - new Date(iso)) / 60000));
    if (m < 1) return 'przed chwilą';
    if (m < 60) return `${m} min temu`;
    const h = Math.round(m / 60); if (h < 24) return `${h} godz. temu`;
    const d = Math.round(h / 24); return d === 1 ? 'wczoraj' : `${d} dni temu`;
  };
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* brak pamięci przeglądarki */ } },
  };
  const getStats = async endpoint => {
    const r = await fetch(endpoint, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  };

  /* Zapowiedź na stronie głównej: średnia ocena */
  const teaser = $('[data-rating-teaser]');
  if (teaser && teaser.dataset.endpoint) {
    getStats(teaser.dataset.endpoint).then(s => {
      $('[data-avg]', teaser).textContent = s.liczba ? pl(s.suma / s.liczba) : '–';
      $('[data-count]', teaser).textContent = s.liczba
        ? `${fmt(s.liczba)} ${plural(s.liczba, 'ocena', 'oceny', 'ocen')} · skala 0–5`
        : 'Twoja ocena może być pierwsza';
    }).catch(() => { $('[data-count]', teaser).textContent = 'Wyniki chwilowo niedostępne'; });
  }

  const rf = $('#rform');
  if (rf) {
    const enabled = rf.dataset.enabled === 'true', endpoint = rf.dataset.endpoint, sitekey = rf.dataset.sitekey;
    const rb = $('#rboxes'), out = $('#rout'), btn = $('button[type=submit]', rf);
    const res = $('#results');
    let sel = null;
    const say = html => { out.innerHTML = `<div class="ok">${html}</div>`; };
    const pick = n => { sel = n; $$('.box', rb).forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.n === sel))); };
    rb.addEventListener('click', e => { const b = e.target.closest('.box'); if (b) pick(+b.dataset.n); });

    /* Wyniki */
    const render = s => {
      if (!res) return;
      const N = s.liczba, R = s.rozklad;
      $('#rerr').hidden = true;
      $('#kN').textContent = fmt(N);
      $('#kAvg').textContent = N ? pl(s.suma / N) : '–';
      $('#kPos').textContent = N ? Math.round((R[3] + R[4] + R[5]) / N * 100) + '%' : '–';
      const mx = Math.max(1, ...R);
      $('#dist').innerHTML = R.map((v, i) => `<div><s>${fmt(v)}</s><i style="height:${v / mx * 100}%"></i>${i}</div>`).join('');
      const tiles = $('#tiles'), W = JSON.parse(tiles.dataset.woj);
      const wm = Math.max(1, ...W.map(w => s.wojewodztwa[w.name] || 0));
      tiles.innerHTML = W.map(w => {
        const n = s.wojewodztwa[w.name] || 0, t = .18 + .82 * n / wm;
        return n
          ? `<div class="tile${t < .45 ? ' lt' : ''}" title="${esc(w.name)}: ${n} ${plural(n, 'ocena', 'oceny', 'ocen')}" style="background:color-mix(in srgb,#d7372b ${Math.round(t * 100)}%,#f3e7e2)"><span>${esc(w.short)}</span><b>${n}</b></div>`
          : `<div class="tile zero" title="${esc(w.name)}: brak ocen"><span>${esc(w.short)}</span><b>0</b></div>`;
      }).join('');
      $('#ticker').innerHTML = s.ostatnie.length
        ? s.ostatnie.map(o => `<li><div>${o.imie ? `<b>${esc(o.imie)}</b>` : 'Anonimowa ocena'} (${esc(o.wojewodztwo)}) – ocena <b>${+o.ocena}</b></div><span>${ago(o.kiedy)}</span></li>`).join('')
        : '<li class="empty">Jeszcze nikt nie ocenił pomysłu. Twoja ocena może być pierwsza.</li>';
    };
    if (enabled && res) {
      getStats(endpoint).then(render).catch(() => {
        const e = $('#rerr'); e.hidden = false; e.textContent = 'Nie udało się wczytać wyników. Spróbuj odświeżyć stronę.';
      });
    }

    /* Moja poprzednia ocena – można ją zmienić */
    const mine = store.get('wl_moja');
    if (enabled && mine) {
      pick(mine.ocena); $('#r-woj').value = mine.wojewodztwo || '';
      $('#r-name').value = mine.imie || ''; $('#r-show').checked = !!mine.pokazImie;
      btn.textContent = 'Zmień ocenę';
      say(`Twoja ocena: <b>${+mine.ocena}</b>. Możesz ją zmienić w dowolnej chwili.`);
    }
    const myId = () => {
      let id = store.get('wl_id');
      if (!id) {
        id = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        store.set('wl_id', id);
      }
      return id;
    };

    /* Cloudflare Turnstile – ładowany dopiero przy pierwszej interakcji z formularzem */
    let tsReady = null, widget = null, token = null;
    const loadTs = () => tsReady ||= new Promise((ok, fail) => {
      if (!enabled || !sitekey) return ok(null);
      window.wlTurnstileLoaded = () => {
        widget = window.turnstile.render('#ts', {
          sitekey, language: 'pl', appearance: 'interaction-only', size: 'flexible',
          callback: t => { token = t; }, 'expired-callback': () => { token = null; }, 'error-callback': () => { token = null; },
        });
        ok(widget);
      };
      const sc = document.createElement('script');
      sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=wlTurnstileLoaded&render=explicit';
      sc.async = true; sc.onerror = () => fail(new Error('turnstile'));
      document.head.appendChild(sc);
    });
    ['pointerdown', 'focusin'].forEach(ev => rf.addEventListener(ev, () => { loadTs().catch(() => {}); }, { once: true }));
    const getToken = async () => {
      await loadTs();
      if (!sitekey) return '';
      for (let i = 0; i < 60 && !token; i++) await new Promise(r => setTimeout(r, 250));
      return token;
    };

    rf.addEventListener('submit', async e => {
      e.preventDefault();
      if ($('#r-hp').value) return;                       // pułapka na boty
      if (sel === null) return say('Wybierz ocenę od 0 do 5.');
      const woj = $('#r-woj').value;
      if (!woj) return say('Wybierz województwo.');
      if (!enabled) {
        return say(`<b>Dziękujemy za próbę!</b> Twoja ocena: ${sel}.<br><span style="font-size:13px">Ocenianie ruszy wkrótce – ta ocena nie została zapisana.</span>`);
      }
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = 'Wysyłam…';
      try {
        let t = '';
        try { t = await getToken(); } catch { /* skrypt weryfikacji się nie wczytał */ }
        if (sitekey && !t) throw new Error('Nie udało się potwierdzić, że nie jesteś botem. Odśwież stronę i spróbuj ponownie.');
        const dane = { ocena: sel, wojewodztwo: woj, imie: $('#r-name').value.trim(), pokazImie: $('#r-show').checked, przegladarka: myId(), turnstile: t, hp: $('#r-hp').value };
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dane) });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.blad || 'Coś poszło nie tak. Spróbuj ponownie za chwilę.');
        const zmiana = !!store.get('wl_moja');
        store.set('wl_moja', { ocena: sel, wojewodztwo: woj, imie: dane.imie, pokazImie: dane.pokazImie });
        render(body);
        say(`<b>Dziękujemy!</b> ${zmiana ? 'Zmieniliśmy Twoją ocenę na' : 'Twoja ocena:'} <b>${sel}</b>. Możesz ją zmienić w dowolnej chwili.`);
        btn.textContent = 'Zmień ocenę';
        if (res && res.getBoundingClientRect().top > innerHeight) res.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      } catch (err) {
        say(esc(err.message));
        btn.textContent = label;
      } finally {
        btn.disabled = false;
        if (widget !== null && window.turnstile) { window.turnstile.reset(widget); token = null; }
      }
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
