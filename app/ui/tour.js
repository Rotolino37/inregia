'use strict';
/* InRegia - guida del relatore: evidenzia i comandi uno alla volta con una breve spiegazione.
 * startTour(steps, onEnd): ogni passo è { sel: [selettori], alt: [selettori di riserva], tab, title, text }.
 * Senza "sel" il passo è un riquadro centrale. onEnd(true) a guida finita, onEnd(false) se saltata. */
(function (G) {
  const visible = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const find = list => (list || []).map(s => [...document.querySelectorAll(s)].find(visible)).filter(Boolean);
  G.startTour = function (steps, onEnd) {
    let i = 0, over = false;
    const bg = document.createElement('div'); bg.className = 'dlg-bg tour'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
    bg.innerHTML = '<div class="tspot"></div><div class="tcard"><div class="tstep num"></div><h2 class="ttitle"></h2><p class="tbody"></p>' +
      '<div class="trow"><button class="btn quiet tskip">Salta la guida</button><span class="sp"></span><button class="btn tprev">Indietro</button><button class="btn primary tnext">Avanti</button></div></div>';
    const q = s => bg.querySelector(s), spot = q('.tspot'), card = q('.tcard');
    const tabNow = () => { const t = document.querySelector('.tab[aria-selected=true]'); return t ? t.dataset.tab : null; };
    const tab0 = tabNow();
    function place() {
      const st = steps[i];
      let els = find(st.sel); if (!els.length) els = find(st.alt);
      if (!els.length) { spot.style.display = 'none'; bg.classList.add('center'); card.style.left = card.style.top = ''; return; }
      bg.classList.remove('center'); spot.style.display = 'block';
      const L = Math.min(...els.map(e => e.getBoundingClientRect().left)), T = Math.min(...els.map(e => e.getBoundingClientRect().top));
      const R = Math.max(...els.map(e => e.getBoundingClientRect().right)), B = Math.max(...els.map(e => e.getBoundingClientRect().bottom));
      const pad = 6; Object.assign(spot.style, { left: (L - pad) + 'px', top: (T - pad) + 'px', width: (R - L + 2 * pad) + 'px', height: (B - T + 2 * pad) + 'px' });
      const W = card.offsetWidth, H = card.offsetHeight, vw = innerWidth, vh = innerHeight, m = 12, gap = 16;
      const cx = Math.max(m, Math.min(vw - W - m, (L + R) / 2 - W / 2)), cy = Math.max(m, Math.min(vh - H - m, (T + B) / 2 - H / 2));
      let x, y;
      if (B + gap + H <= vh - m) { x = cx; y = B + gap; }
      else if (T - gap - H >= m) { x = cx; y = T - gap - H; }
      else if (L - gap - W >= m) { x = L - gap - W; y = cy; }
      else if (R + gap + W <= vw - m) { x = R + gap; y = cy; }
      else { x = cx; y = cy; }
      card.style.left = Math.round(x) + 'px'; card.style.top = Math.round(y) + 'px';
    }
    function show() {
      const st = steps[i];
      if (st.tab && tabNow() !== st.tab) { const t = document.querySelector('.tab[data-tab=' + st.tab + ']'); if (t) t.click(); }
      q('.tstep').textContent = 'Passaggio ' + (i + 1) + ' di ' + steps.length;
      q('.ttitle').textContent = st.title; q('.tbody').textContent = st.text;
      q('.tprev').style.visibility = i ? 'visible' : 'hidden';
      q('.tnext').textContent = i === steps.length - 1 ? 'Inizia' : 'Avanti';
      q('.tskip').style.visibility = i === steps.length - 1 ? 'hidden' : 'visible';
      requestAnimationFrame(place);
    }
    function end(finished) {
      if (over) return; over = true;
      document.removeEventListener('keydown', kh, true); removeEventListener('resize', place); bg.remove();
      const t = tab0 && document.querySelector('.tab[data-tab=' + tab0 + ']'); if (t && tabNow() !== tab0) t.click();
      if (onEnd) onEnd(!!finished);
    }
    const next = () => { if (i >= steps.length - 1) end(true); else { i++; show(); } };
    const prev = () => { if (i > 0) { i--; show(); } };
    const kh = e => {
      e.stopPropagation();
      if (['Enter', ' ', 'ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
      else if (e.key === 'Escape') { e.preventDefault(); end(false); }
    };
    q('.tnext').onclick = next; q('.tprev').onclick = prev; q('.tskip').onclick = () => end(false);
    document.addEventListener('keydown', kh, true); addEventListener('resize', place);
    document.body.appendChild(bg); show(); q('.tnext').focus();
    return () => end(false);
  };
})(window);
