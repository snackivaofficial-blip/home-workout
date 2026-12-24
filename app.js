(() => {
  const $ = (q, r = document) => r.querySelector(q);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MUSCLE = { neck: 'Neck', traps: 'Upper back and neck', shoulders: 'Shoulders', chest: 'Chest', back: 'Back', lowback: 'Lower back', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', obliques: 'Waist', glutes: 'Glutes', quads: 'Front thighs', hams: 'Hamstrings', inner: 'Inner thighs', calves: 'Calves' };
  const GEAR = ['All', 'Body', 'Dumbbells', 'Barbell', 'Bands', 'Push-up bar', 'Ab wheel', 'Bench', 'Elliptical', 'Skipping rope', 'Stretch'];
  const AMOUNT = { lift: 'reps', reps: 'reps', hold: 'sec', time: 'min' };

  // ---- dates (local time, weeks start on Monday) ----
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const wd = d => (d.getDay() + 6) % 7;
  const today = () => key(new Date());
  const fmt = (k, o) => parse(k).toLocaleDateString(undefined, o);

  const st = { view: 'plan', date: today(), asToday: false, gear: 'All', month: today().slice(0, 7), pick: today() };
  let unit = localStorage.getItem('hw.unit') || (/^(en-US|en-LR|my)/.test(navigator.language) ? 'lb' : 'kg');

  // ---- pieces ----
  const body = (m, a = [], cls = '') => `<svg class="body ${cls}" viewBox="0 0 212 222" role="img" aria-label="Muscles worked: ${esc(m.concat(a).map(x => MUSCLE[x]).join(', '))}">` +
    BODY.map((side, i) => `<g transform="translate(${i * 110 + 1} 1)">${side.map(([k, d]) => `<path d="${d}" class="${m.includes(k) ? 'm' : a.includes(k) ? 'a' : ''}"/>`).join('')}</g>`).join('') + '</svg>';
  const pics = e => `<div class="pics n${e.img.length}">` + e.img.map((f, i) =>
    `<figure><img src="img/${f}.webp" alt="${esc(e.n)}, ${e.img.length > 1 ? (i ? 'finish' : 'start') + ' position' : 'position to hold'}" loading="lazy">${e.img.length > 1 ? `<figcaption>${i + 1}</figcaption>` : ''}</figure>`).join('') + '</div>';
  const gear = e => e.gear === 'Stretch' ? 'Stretch' : [e.gear === 'Body' ? (e.bench ? '' : 'No equipment') : e.gear, e.bench ? 'Bench' : ''].filter(Boolean).join(' + ');
  const dose = e => (e.sets > 1 ? `${e.sets} × ` : '') + e.reps;
  const names = a => a.map(x => MUSCLE[x]).join(', ');
  const info = e => `
    <ol class="how">${e.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
    ${e.easy ? `<p class="tip"><b>Easier:</b> ${esc(e.easy)}</p>` : ''}${e.care ? `<p class="tip"><b>Take care:</b> ${esc(e.care)}</p>` : ''}`;
  const muscles = e => `<div class="mus">${body(e.m, e.a)}<p><b>${names(e.m)}</b>${e.a.length ? `<br>also ${names(e.a).toLowerCase()}` : ''}</p></div>`;

  const setText = (e, s) => e.kind === 'lift' ? `${s[0]} × ${s[1] ? s[1] + ' ' + (s[2] || unit) : 'no weight'}` : `${s[0]} ${AMOUNT[e.kind]}`;
  const last = (id, before) => Object.keys(Store.days).filter(d => d < before && Store.days[d].ex[id]?.some(Boolean)).sort().pop();
  const conv = (w, from) => !w || !from || from === unit ? w : Math.round((from === 'kg' ? w * 2.20462 : w / 2.20462) * 2) / 2;

  function logger(id, date) {
    const e = EX[id], done = Store.day(date).ex[id] || [], ld = last(id, date), prev = ld ? Store.days[ld].ex[id] : [];
    const n = Math.max(e.sets, done.length);
    const first = parseInt(e.reps), best = isBest(id, date);
    return `<div class="logger" data-id="${id}" data-date="${date}">
      ${Array.from({ length: n }, (_, i) => {
        const s = done[i], p = prev[i] || prev.filter(Boolean).pop() || [];
        return `<div class="set${s ? ' on' : ''}"><button class="tick" data-act="tick" data-i="${i}" aria-pressed="${!!s}" aria-label="Set ${i + 1} of ${esc(e.n)} done">${s ? '✓' : i + 1}</button>
        <label><input inputmode="numeric" data-f="0" data-i="${i}" value="${s ? s[0] : ''}" placeholder="${p[0] || first}" aria-label="Set ${i + 1} ${AMOUNT[e.kind]}">${AMOUNT[e.kind]}</label>
        ${e.kind === 'lift' ? `<label><input inputmode="decimal" data-f="1" data-i="${i}" value="${s && s[1] ? conv(s[1], s[2]) : ''}" placeholder="${conv(p[1], p[2]) || '0'}" aria-label="Set ${i + 1} weight in ${unit}">${unit}</label>` : ''}</div>`;
      }).join('')}
      <p class="prev">${ld ? `Last time, ${fmt(ld, { month: 'short', day: 'numeric' })}: ${prev.filter(Boolean).map(s => setText(e, s)).join(', ')}` : 'Tap a number when you finish that set.'}</p>${best ? `<p class="pb">★ Personal best: ${setText(e, best.s)}</p>` : ''}</div>`;
  }
  const count = (d, ids) => { const r = Store.day(d); return ids.filter(i => r.ex[i]?.some(Boolean)).length; };

  // ---- personal bests and streak ----
  const worked = d => Object.values(Store.days[d]?.ex || {}).some(s => s.some(Boolean));
  const pounds = s => !s[1] ? 0 : s[2] === 'kg' ? s[1] * 2.20462 : s[1];
  // Heavier wins, then more reps. Without a weight, the bigger amount wins.
  const beats = (e, s, t) => e.kind !== 'lift' ? s[0] > t[0] : Math.abs(pounds(s) - pounds(t)) > .3 ? pounds(s) > pounds(t) : s[0] > t[0];
  const top = (e, sets) => (sets || []).filter(Boolean).reduce((b, s) => !b || beats(e, s, b) ? s : b, null);
  // Every day this exercise was logged, oldest first: { d, s: best set that day, pb: it beat all earlier days }
  function history(id) {
    let best = null;
    return Object.keys(Store.days).filter(d => Store.days[d].ex[id]?.some(Boolean)).sort().map(d => {
      const s = top(EX[id], Store.days[d].ex[id]), pb = !!best && beats(EX[id], s, best);
      if (!best || pb) best = s;
      return { d, s, pb };
    });
  }
  const isBest = (id, date) => EX[id].gear !== 'Stretch' && history(id).find(h => h.d === date && h.pb);
  function streak() {
    const t = today(), days = Object.keys(Store.days).filter(d => d <= t && worked(d)).sort();
    let n = 0, max = 0, prev = null;
    const joined = (a, b) => { let d = add(parse(a), 1); while (key(d) < b) { if (wd(d) !== 6) return false; d = add(d, 1); } return true; };
    for (const d of days) { n = prev && joined(prev, d) ? n + 1 : 1; max = Math.max(max, n); prev = d; }
    return { now: prev && (prev === t || joined(prev, t)) ? n : 0, top: max };
  }

  // ---- plan ----
  function plan() {
    const i = wd(parse(st.date)), D = DAYS[i], mon = add(parse(st.date), -i), t = today();
    const future = st.date > t, logTo = !future ? st.date : st.asToday ? t : null;
    const ids = [...D.x, ...D.c], m = [...new Set(D.x.concat(D.x.length ? [] : D.c).flatMap(x => EX[x].m))];
    const a = [...new Set(D.x.flatMap(x => EX[x].a))].filter(x => !m.includes(x));
    const card = id => { const e = EX[id]; return `<article class="ex${logTo && count(logTo, [id]) ? ' did' : ''}" id="ex-${id}">
      ${pics(e)}<div class="txt"><h3>${esc(e.n)}</h3><p class="dose"><b>${dose(e)}</b>${e.rest ? `<span>rest ${e.rest} sec</span>` : ''}<span>${gear(e)}</span></p>${info(e)}</div>
      <div class="side">${muscles(e)}${logTo ? logger(id, logTo) : ''}</div></article>`; };
    return `<div class="plan">
      <aside>
        <div class="weekbar"><button data-act="week" data-n="-7" aria-label="Previous week">‹</button><span>${fmt(key(mon), { month: 'short', day: 'numeric' })} – ${fmt(key(add(mon, 6)), { month: 'short', day: 'numeric' })}</span><button data-act="week" data-n="7" aria-label="Next week">›</button></div>
        <div class="days">${DAYS.map((x, j) => { const k = key(add(mon, j)); return `<button data-act="day" data-d="${k}" class="${k === st.date ? 'sel' : ''}${k === t ? ' now' : ''}"${k === st.date ? ' aria-current="date"' : ''}>
          <span class="dn">${x.d.slice(0, 3)}</span><span class="num">${parse(k).getDate()}</span><span class="dt">${x.t}</span>${Store.hasWork(Store.days[k]) ? '<span class="dot" title="Logged"></span>' : ''}</button>`; }).join('')}</div>
      </aside>
      <section>
        <div class="dayhead"><div><p class="when">${st.date === t ? 'Today' : D.d}, ${fmt(st.date, { month: 'long', day: 'numeric' })}</p><h2>${D.t}</h2><p class="sub">${D.s}</p>
          ${D.warm ? `<p><b>Warm up.</b> ${D.warm}</p>` : D.x.length ? '<p>An easier day for your muscles. Get your heart working, then stretch.</p>' : '<p>No training today. Your muscles rebuild while you rest. Do these gently and never push into pain.</p>'}
          ${future ? `<p class="future">${st.asToday ? 'Saving this workout under today.' : `This day has not come yet. <button data-act="astoday">Do it today instead</button>`}</p>` : ''}</div>
          ${body(m, a, 'big')}</div>
        ${D.x.map(card).join('')}
        <h2 class="part">${D.x.length > 1 ? 'Cool down' : 'Stretches'}</h2>${D.c.map(card).join('')}
        ${logTo ? `<p class="acts"><button class="btn quiet" data-act="addto" data-d="${logTo}">Add another exercise</button></p><label class="note">Note for ${fmt(logTo, { weekday: 'long', month: 'short', day: 'numeric' })}<textarea data-act-note="${logTo}" rows="2" maxlength="500" placeholder="How did it feel?">${esc(Store.day(logTo).note || '')}</textarea></label>` : ''}
        <details class="rules"><summary>How to choose weights and progress</summary>
          <p>Pick a weight where the last two reps are hard but your form stays clean. When you reach the top number of reps in every set, go up by the smallest weight you have.</p>
          <p>New to lifting? Do two sets instead of three for the first two weeks.</p>
          <p>For your heart, health guidelines suggest at least 150 minutes of moderate activity a week. Thursday covers 30 to 40 of them, so add short brisk walks on other days.</p></details>
      </section></div>`;
  }

  // ---- health message, shown when a day is opened ----
  // ---- library ----
  const dayOf = id => DAYS.find(d => d.x.includes(id) || d.c.includes(id))?.d || 'Extra, to swap in';
  const addDate = () => st.addTo || today();
  function library() {
    const list = Object.entries(EX).filter(([, e]) => !e.off && (st.gear === 'All' || e.gear === st.gear || (st.gear === 'Bench' && e.bench)));
    const d = addDate();
    return `<div class="libhead"><div><h2>${st.addTo ? 'Choose what you did' : 'Exercises'}</h2><p class="sub">Tap a picture to see how to do it and add it to your log for ${d === today() ? 'today' : fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })}.</p></div>${st.addTo ? '<button class="btn" data-act="doneadd">Done</button>' : ''}</div><div class="chips" role="group" aria-label="Filter by equipment">${GEAR.map(g => `<button data-act="gear" data-g="${g}" aria-pressed="${g === st.gear}">${g === 'Body' ? 'Body weight' : g}</button>`).join('')}</div>
      <div class="grid">${list.map(([id, e]) => `<button class="tile${count(d, [id]) ? ' did' : ''}" data-act="open" data-id="${id}">${pics(e)}<b>${esc(e.n)}</b><span>${names(e.m)}</span><span class="on-day">${count(d, [id]) ? '✓ In your log' : dayOf(id)}</span></button>`).join('')}</div>`;
  }

  // ---- log ----
  function log() {
    const [y, mo] = st.month.split('-').map(Number), start = new Date(y, mo - 1, 1), len = new Date(y, mo, 0).getDate(), t = today();
    const mon = add(new Date(), -wd(new Date())), wk = Array.from({ length: 7 }, (_, i) => key(add(mon, i)));
    const active = wk.filter(d => Object.values(Store.day(d).ex).some(s => s.some(Boolean))).length;
    const sets = wk.reduce((n, d) => n + Object.values(Store.day(d).ex).flat().filter(Boolean).length, 0);
    const r = Store.day(st.pick), ids = Object.keys(r.ex).filter(i => EX[i] && r.ex[i].some(Boolean));
    const run = streak();
    return `<div class="logpage"><section><h2>My log</h2>
      <dl class="stats"><div><dt>Streak</dt><dd>${run.now} <small>${run.now === 1 ? 'day' : 'days'}</small></dd></div><div><dt>Longest</dt><dd>${run.top} <small>${run.top === 1 ? 'day' : 'days'}</small></dd></div><div><dt>This week</dt><dd>${active} <small>of 7 days</small></dd></div></dl>
      <p class="hint">${sets} ${sets === 1 ? 'set' : 'sets'} done this week. A Sunday off does not break your streak.</p>
      <div class="weekbar"><button data-act="month" data-n="-1" aria-label="Previous month">‹</button><span>${start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span><button data-act="month" data-n="1" aria-label="Next month">›</button></div>
      <div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<i>${x}</i>`).join('')}${'<u></u>'.repeat(wd(start))}${Array.from({ length: len }, (_, i) => { const k = key(new Date(y, mo - 1, i + 1)); return `<button data-act="pick" data-d="${k}" class="${Store.hasWork(Store.days[k]) ? 'has' : ''}${k === st.pick ? ' sel' : ''}${k === t ? ' now' : ''}" aria-label="${fmt(k, { month: 'long', day: 'numeric' })}${Store.hasWork(Store.days[k]) ? ', logged' : ''}">${i + 1}</button>`; }).join('')}</div></section>
      <section><h2>${fmt(st.pick, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>
      ${ids.length || r.note ? `<table><tbody>${ids.map(i => `<tr><th scope="row"><button class="link" data-act="open" data-id="${i}" data-date="${st.pick}">${esc(EX[i].n)}</button></th><td>${r.ex[i].filter(Boolean).map(s => setText(EX[i], s)).join('<br>')}${isBest(i, st.pick) ? '<br><span class="pb">★ Personal best</span>' : ''}</td></tr>`).join('')}</tbody></table>${r.note ? `<p class="quote">${esc(r.note)}</p>` : ''}` : '<p>Nothing logged on this day.</p>'}
      ${st.pick <= t ? `<p class="acts"><button class="btn" data-act="addto" data-d="${st.pick}">Add an exercise</button><button class="btn quiet" data-act="goto" data-d="${st.pick}">Open the ${DAYS[wd(parse(st.pick))].d} plan</button></p>` : ''}
</section></div>${progress()}`;
  }

  // ---- progress ----
  const weight = s => conv(s[1], s[2]);
  const short = d => fmt(d, { month: 'short', day: 'numeric' });
  let points = [];
  function progress() {
    const all = Object.keys(EX).filter(i => EX[i].gear !== 'Stretch').map(i => [i, history(i)]).filter(([, h]) => h.length);
    if (!all.length) return '<div class="progress"><section><h2>Progress</h2><p>Log a workout and your lifts and personal bests will show here.</p></section></div>';
    const lifts = all.map(([i, h]) => [i, h.filter(p => p.s[1])]).filter(([, h]) => h.length).sort((p, q) => EX[p[0]].n.localeCompare(EX[q[0]].n));
    if (!lifts.some(([i]) => i === st.lift)) st.lift = lifts.slice().sort((p, q) => q[1].at(-1).d.localeCompare(p[1].at(-1).d))[0]?.[0];
    const h = lifts.find(([i]) => i === st.lift)?.[1];
    const bests = all.map(([i, x]) => { const s = top(EX[i], x.map(p => p.s)); return [i, s, x.find(p => p.s === s).d]; }).sort((p, q) => EX[p[0]].n.localeCompare(EX[q[0]].n));
    return `<div class="progress"><section><h2>Progress</h2>
      ${h ? `<label class="pick">Lift <select data-lift>${lifts.map(([i]) => `<option value="${i}"${i === st.lift ? ' selected' : ''}>${esc(EX[i].n)}</option>`).join('')}</select></label>
      ${chart(h)}
      <details><summary>Show the numbers</summary><table><tbody>${h.slice().reverse().map(p => `<tr><th scope="row">${fmt(p.d, { month: 'short', day: 'numeric', year: 'numeric' })}</th><td>${p.pb ? '<span class="pb">★</span> ' : ''}${setText(EX[st.lift], [p.s[0], weight(p.s)])}</td></tr>`).join('')}</tbody></table></details>` : '<p>Add a weight to a lift and its chart will show here.</p>'}
      </section><section><h2>Personal bests</h2><table><tbody>${bests.map(([i, s, d]) => `<tr><th scope="row">${esc(EX[i].n)}</th><td>${setText(EX[i], [s[0], weight(s)])}<br><small>${short(d)}</small></td></tr>`).join('')}</tbody></table></section></div>`;
  }
  function chart(h) {
    const wide = innerWidth > 760, W = Math.min(1180, innerWidth - 32) - (wide ? 408 : 0), H = wide ? 300 : 230, L = 44, R = 28, T = 30, B = 30;
    const w = h.map(p => weight(p.s)), lo = Math.min(...w), hi = Math.max(...w);
    const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(s => (hi - lo) / s <= 3) || 1000;
    let y0 = Math.max(0, Math.floor(lo / step) * step), y1 = Math.ceil(hi / step) * step;
    if (y0 === y1) { y0 = Math.max(0, y0 - step); y1 += step; }
    const t = h.map(p => parse(p.d).getTime()), span = t.at(-1) - t[0];
    const X = i => span ? L + (t[i] - t[0]) / span * (W - L - R) : (L + W - R) / 2, Y = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
    points = h.map((p, i) => ({ x: X(i), y: Y(w[i]), value: setText(EX[st.lift], [p.s[0], w[i]]), label: fmt(p.d, { weekday: 'short', month: 'short', day: 'numeric' }) + (p.pb ? ', personal best' : '') }));
    const ticks = []; for (let v = y0; v <= y1 + 1e-6; v += step) ticks.push(v);
    const max = w.lastIndexOf(hi), end = w.length - 1;
    return `<figure class="chart"><figcaption>Heaviest set each day, in ${unit}. ★ marks a personal best.</figcaption>
      <div class="plot"><svg viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${esc(EX[st.lift].n)}: ${w[0]} ${unit} on ${short(h[0].d)}, ${w[end]} ${unit} on ${short(h[end].d)}, heaviest ${hi} ${unit}. Use the arrow keys to read each day.">
      ${ticks.map(v => `<line class="rule" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 10}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
      <text x="${span ? L : X(0)}" y="${H - 6}" text-anchor="${span ? 'start' : 'middle'}">${short(h[0].d)}</text>${span ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${short(h[end].d)}</text>` : ''}
      <line class="hair" y1="${T}" y2="${H - B}" hidden/>
      <polyline points="${points.map(p => `${p.x},${p.y}`).join(' ')}"/>
      ${points.map((p, i) => `<circle cx="${p.x}" cy="${p.y}" r="5"/>${h[i].pb || i === max || i === end ? `<text class="val" x="${p.x}" y="${p.y - 12}" text-anchor="${span && i === end ? 'end' : 'middle'}">${h[i].pb ? '★ ' : ''}${i === max || i === end ? w[i] : ''}</text>` : ''}`).join('')}</svg>
      <div class="tipbox" hidden><b></b><span></span></div></div>${h.length === 1 ? '<p class="hint">Log this lift on another day to see the line grow.</p>' : ''}</figure>`;
  }
  function point(svg, i) {
    const p = points[i], tip = $('.tipbox'), hair = $('.hair', svg), k = svg.clientWidth / svg.viewBox.baseVal.width;
    svg.dataset.i = p ? i : ''; tip.hidden = !p; hair.toggleAttribute('hidden', !p);
    if (!p) return;
    hair.setAttribute('x1', p.x); hair.setAttribute('x2', p.x);
    $('b', tip).textContent = p.value; $('span', tip).textContent = p.label;
    tip.style.left = Math.max(0, Math.min(p.x * k - tip.offsetWidth / 2, svg.clientWidth - tip.offsetWidth)) + 'px';
    tip.style.top = (p.y * k > 90 ? p.y * k - tip.offsetHeight - 24 : p.y * k + 30) + 'px';
  }
  for (const type of ['pointermove', 'pointerdown']) document.addEventListener(type, ev => {
    const svg = ev.target.closest?.('.plot svg'); if (!svg) { const open = $('.plot svg'); if (open?.dataset.i) point(open, -1); return; }
    const x = (ev.clientX - svg.getBoundingClientRect().left) / svg.clientWidth * svg.viewBox.baseVal.width;
    point(svg, points.reduce((b, p, i) => Math.abs(p.x - x) < Math.abs(points[b].x - x) ? i : b, 0));
  });
  document.addEventListener('keydown', ev => {
    const svg = ev.target.closest?.('.plot svg'), by = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (!svg || !by) return;
    ev.preventDefault(); point(svg, svg.dataset.i ? Math.max(0, Math.min(points.length - 1, +svg.dataset.i + by)) : points.length - 1);
  });
  document.addEventListener('focusout', ev => { const svg = ev.target.closest?.('.plot svg'); if (svg) point(svg, -1); });
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; if (st.view === 'log' && !dlg.open) render(); } });

  // ---- render ----
  function render() {
    const f = document.activeElement, id = f?.closest?.('.logger')?.dataset.id, sel = id && f.dataset.f !== undefined ? `#ex-${id} [data-f="${f.dataset.f}"][data-i="${f.dataset.i}"]` : id && f.dataset.act === 'tick' ? `#ex-${id} [data-act=tick][data-i="${f.dataset.i}"]` : null;
    $('#main').innerHTML = { plan, library, log }[st.view]();
    document.querySelectorAll('nav [data-view]').forEach(b => b.toggleAttribute('aria-current', b.dataset.view === st.view));
    if (sel) $(sel)?.focus({ preventScroll: true });
    account();
  }
  function account() {
    $('h1').textContent = document.title = (Store.name ? Store.name + '’s' : 'Puli’s Family') + ' Home Workout';
    $('.account').textContent = !Store.cloud ? 'Saved on this phone' : !Store.user ? 'Sign in' : { saving: 'Saving…', saved: 'Saved online', offline: 'Offline, will retry', signin: 'Sign in again' }[Store.status];
  }
  const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3500); };
  const dlg = $('#dlg');
  const show = h => { dlg.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button>` + h; if (!dlg.open) dlg.showModal(); };

  function update(id, date, fn) {
    const r = structuredClone(Store.day(date)), had = isBest(id, date)?.s; r.ex ||= {};
    const s = r.ex[id] || []; fn(s);
    for (let i = 0; i < s.length; i++) s[i] ||= null;
    if (s.some(Boolean)) r.ex[id] = s; else delete r.ex[id];
    Store.set(date, r);
    const now = isBest(id, date)?.s; if (now && (!had || beats(EX[id], now, had))) toast(`★ New personal best: ${setText(EX[id], now)}`);
    const c = dlg.open ? dlg : $('#ex-' + id), was = document.activeElement, q = was?.dataset.f !== undefined ? `[data-f="${was.dataset.f}"][data-i="${was.dataset.i}"]` : was?.dataset.act === 'tick' ? `[data-act=tick][data-i="${was.dataset.i}"]` : null;
    c.classList.toggle('did', !!r.ex[id]);
    $('.logger', c).outerHTML = logger(id, date);
    if (q && c.contains(was) === false) $(q, c)?.focus({ preventScroll: true });
    account();
  }
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return n > 0 && n < 10000 ? Math.round(n * 100) / 100 : 0; };
  const rowVals = (box, i, e) => {
    const v = f => { const x = $(`[data-f="${f}"][data-i="${i}"]`, box); return x ? num(x.value) || num(x.placeholder) : 0; };
    return e.kind === 'lift' ? [v(0), v(1), unit] : [v(0)];
  };

  // ---- account dialog ----
  // Ask once per phone and account, when the online log has loaded and holds no name yet.
  function askName() {
    if (dlg.open || !Store.user || Store.status !== 'saved' || Store.name) return;
    const k = 'hw.asked.' + Store.id; if (localStorage.getItem(k)) return;
    localStorage.setItem(k, 1); nameDialog();
  }
  function nameDialog() {
    show(`<h2>What is your first name?</h2><p>It goes at the top of the page, so you can see whose log is open.</p><form id="name">
      <label>First name<input name="first" autocomplete="given-name" maxlength="20" value="${esc(Store.name)}" required></label><button class="btn">Save name</button></form>`);
  }
  function accountDialog(step = {}) {
    const units = `<fieldset><legend>Weights in</legend>${['lb', 'kg'].map(u => `<label><input type="radio" name="unit" value="${u}"${u === unit ? ' checked' : ''}> ${u}</label>`).join('')}</fieldset>`;
    if (!Store.cloud) return show(`<h2>Your log</h2><p>Workouts are saved on this phone only. Online saving with your own sign-in is not switched on yet.</p>${units}`);
    if (Store.user && Store.status !== 'signin') {
      const n = Store.localCount();
      return show(`<h2>Your account</h2><p>Signed in as ${esc(Store.name || Store.user)}. Only you can see your log. <button data-act="name">${Store.name ? 'Change name' : 'Add your name'}</button></p>
        ${n ? `<p>This phone has ${n} ${n === 1 ? 'day' : 'days'} saved from before you signed in. <button data-act="adopt">Add to my account</button></p>` : ''}${units}<button class="btn quiet" data-act="signout">Sign out</button>`);
    }
    const f = { in: ['Sign in', `<label>Password<input name="password" type="password" autocomplete="current-password" required></label>`, 'Sign in', '<button type="button" class="link" data-act="forgot">Forgot your password?</button>'],
      first: ['Choose your password', `<p>This replaces the temporary password from your email.</p><label>New password<input name="password" type="password" autocomplete="new-password" minlength="10" required></label><p class="hint">At least 10 characters, with a letter and a number.</p>`, 'Save password', ''],
      forgot: ['Reset your password', '<p>We will email you a code.</p>', 'Send code', ''],
      reset: ['Enter your code', `<label>Code from the email<input name="code" inputmode="numeric" autocomplete="one-time-code" required></label><label>New password<input name="password" type="password" autocomplete="new-password" minlength="10" required></label><p class="hint">At least 10 characters, with a letter and a number.</p>`, 'Save password', ''] }[step.mode || 'in'];
    show(`<h2>${f[0]}</h2><form id="auth" data-mode="${step.mode || 'in'}" data-session="${esc(step.session || '')}">
      <label${step.mode === 'first' || step.mode === 'reset' ? ' hidden' : ''}>Email<input name="email" type="email" autocomplete="username" value="${esc(step.email || Store.user || '')}" required></label>${f[1]}
      <p class="err" role="alert"></p><button class="btn">${f[2]}</button>${f[3]}</form>`);
  }
  document.addEventListener('submit', async ev => {
    if (ev.target.id === 'name') {
      ev.preventDefault();
      const n = ev.target.elements.first.value.trim(); if (!n) return;
      Store.setName(n); dlg.close(); account(); return;
    }
    if (ev.target.id !== 'auth') return;
    ev.preventDefault();
    const f = ev.target, b = $('.btn', f), v = n => f.elements[n]?.value ?? '', email = v('email').trim().toLowerCase(), mode = f.dataset.mode;
    b.disabled = true; $('.err', f).textContent = '';
    try {
      if (mode === 'forgot') { await Store.forgot(email); return accountDialog({ mode: 'reset', email }); }
      if (mode === 'reset') await Store.reset(email, v('code').trim(), v('password'));
      const r = mode === 'first' ? await Store.firstPassword(email, v('password'), f.dataset.session) : await Store.signIn(email, v('password'));
      if (r.session) return accountDialog({ mode: 'first', email, session: r.session });
      render(); Store.localCount() ? accountDialog() : dlg.close(); toast('You are signed in.'); askName();
    } catch (e) { $('.err', f).textContent = e.message; } finally { b.disabled = false; }
  });

  // ---- events ----
  document.addEventListener('click', async ev => {
    if (ev.target === dlg) return dlg.close();
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.view) { st.addTo = null; st.view = b.dataset.view; render(); scrollTo(0, 0); return; }
    const box = b.closest('.logger'), A = {
      day() { st.date = b.dataset.d; st.asToday = false; render(); },
      week() { st.date = key(add(parse(st.date), +b.dataset.n)); st.asToday = false; render(); },
      astoday() { st.asToday = true; render(); },
      tick() { const { id, date } = box.dataset, i = +b.dataset.i; update(id, date, s => { s[i] = s[i] ? null : rowVals(box, i, EX[id]); }); },
      gear() { st.gear = b.dataset.g; render(); },
      addto() { st.addTo = b.dataset.d; st.view = 'library'; render(); scrollTo(0, 0); },
      doneadd() { st.pick = st.addTo; st.month = st.pick.slice(0, 7); st.addTo = null; st.view = 'log'; render(); scrollTo(0, 0); },
      open() { const id = b.dataset.id, e = EX[id], d = b.dataset.date || addDate(); show(`${pics(e)}<h2>${esc(e.n)}</h2><p class="dose"><b>${dose(e)}</b>${e.rest ? `<span>rest ${e.rest} sec</span>` : ''}<span>${gear(e)}</span><span>${dayOf(id)}</span></p>${info(e)}${muscles(e)}<div class="addlog"><h3>Add to my log, ${d === today() ? 'today' : fmt(d, { weekday: 'short', month: 'short', day: 'numeric' })}</h3>${logger(id, d)}<button class="btn" data-act="close">Done</button></div>`); dlg.scrollTop = 0; },
      month() { const [y, m] = st.month.split('-').map(Number); st.month = key(new Date(y, m - 1 + +b.dataset.n, 1)).slice(0, 7); render(); },
      pick() { st.pick = b.dataset.d; render(); },
      goto() { st.date = b.dataset.d; st.asToday = false; st.view = 'plan'; render(); scrollTo(0, 0); },
      account() { accountDialog(); },
      name() { nameDialog(); },
      forgot() { accountDialog({ mode: 'forgot', email: $('#auth').elements.email.value }); },
      async adopt() { b.disabled = true; await Store.adoptLocal(); accountDialog(); toast('Added to your account.'); },
      async signout() { b.disabled = true; if (await Store.signOut()) { dlg.close(); render(); } else { b.disabled = false; toast('Some workouts are not saved online yet. Connect to the internet, then sign out.'); } },
      close() { dlg.close(); },
    };
    A[b.dataset.act]?.();
  });
  document.addEventListener('change', ev => {
    const x = ev.target;
    if (x.name === 'unit') { unit = x.value; localStorage.setItem('hw.unit', unit); render(); return; }
    if (x.dataset.lift !== undefined) { st.lift = x.value; render(); $('[data-lift]').focus({ preventScroll: true }); return; }
    if (x.dataset.actNote) { const r = structuredClone(Store.day(x.dataset.actNote)); r.note = x.value.trim(); Store.set(x.dataset.actNote, r); account(); return; }
    const box = x.closest('.logger'); if (!box) return;
    const { id, date } = box.dataset, i = +x.dataset.i, had = Store.day(date).ex[id]?.[i];
    if (had) update(id, date, s => { s[i] = rowVals(box, i, EX[id]); if (x.dataset.f === '1' && !x.value) s[i][1] = 0; });
    else if (x.dataset.f === (EX[id].kind === 'lift' ? '1' : '0') && num(x.value)) update(id, date, s => { s[i] = rowVals(box, i, EX[id]); });
  });
  dlg.addEventListener('close', () => { if (st.view === 'plan') { if (stale) { stale = false; render(); } } else { const y = scrollY; render(); scrollTo(0, y); } askName(); });
  let stale = false;
  Store.onChange(() => { if (dlg.open) stale = true; if (dlg.open || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) account(); else render(); askName(); });
  addEventListener('pagehide', () => document.activeElement?.blur?.());
  render();
})();
