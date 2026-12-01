'use strict';

// su GitHub Actions i fallimenti diventano annotazioni, leggibili senza accesso ai log
const ghErr = m => { if (process.env.GITHUB_ACTIONS) console.log('::error::' + String(m).replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A').slice(0, 900)); };
/*
 * InRegia - test con due schermi (finti): numeri identificativi, scelta dello schermo, inversione relatore/proiettore, guida.
 * I due schermi sono 1920x1080 affiancati: serve uno schermo virtuale largo almeno 3840 punti.
 *   xvfb-run -a -s "-screen 0 3840x1080x24" node tests/screens.js
 */
const path = require('path');
const fs = require('fs');
const os = require('os');
const APP = path.join(__dirname, '..', 'app');
const { _electron } = require(path.join(APP, 'node_modules', 'playwright-core'));
const FIX = path.join(__dirname, 'fixtures');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const R = { ok: true, checks: [] };
function check(name, cond, info) { if (!cond) { R.ok = false; ghErr('FAIL ' + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); } console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); }
async function until(fn, ms, step) { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step || 200); } }

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'inregia-screens-'));
  const data = path.join(tmp, 'data'), inst = path.join(tmp, 'install');
  fs.mkdirSync(inst, { recursive: true });
  const DISPLAYS = [{ id: 1, x: 0, y: 0, w: 1920, h: 1080 }, { id: 2, x: 1920, y: 0, w: 1920, h: 1080 }];
  const env = Object.assign({ INREGIA_LANG: 'it' }, process.env, { INREGIA_DATA: data, INREGIA_INSTALL: inst, INREGIA_NO_UPDATE_CHECK: '1', INREGIA_FAKE_DISPLAYS: JSON.stringify(DISPLAYS) });
  const launch = extra => _electron.launch({ executablePath: require(path.join(APP, 'node_modules', 'electron')), args: process.platform === 'linux' ? ['--no-sandbox', APP] : [APP], env: Object.assign({}, env, extra || {}) });
  let app;
  try {
    /* importazione (una volta) */
    app = await launch();
    const lib = await app.firstWindow(); await lib.waitForSelector('#v-decks', { timeout: 30000 });
    const pptx = path.join(tmp, 'Prova.pptx'); fs.copyFileSync(path.join(FIX, 'test.pptx'), pptx);
    await lib.evaluate(p => DP.invoke('lib:import', [p]), pptx);
    const ready = await until(async () => { const l = await lib.evaluate(() => DP.invoke('lib:list')); const d = l.decks[0]; return d && d.status === 'ready'; }, 600000, 1000);
    check('presentazione importata', !!ready);
    await app.evaluate(({ app }) => app.exit(0)).catch(() => {}); await sleep(1500);
    if (!ready) throw new Error('import fallito');

    /* relatore su schermo 1, proiettore spento */
    app = await launch({ INREGIA_OPEN: 'Prova' });
    const winOf = n => app.windows().find(w => !w.isClosed() && w.url().includes(n));
    const pr = await until(() => winOf('presenter.html'), 20000), au = await until(() => winOf('audience.html'), 20000);
    const errs = []; pr.on('pageerror', e => errs.push(e.message)); au.on('pageerror', e => errs.push('proiettore: ' + e.message));
    await pr.waitForLoadState(); await sleep(2500);
    const bounds = () => app.evaluate(({ BrowserWindow }) => { const o = {}; for (const w of BrowserWindow.getAllWindows()) { if (w.isDestroyed()) continue; const u = w.webContents.getURL(); if (u.includes('presenter.html')) o.pres = w.getBounds(); else if (u.includes('audience.html')) o.aud = w.getBounds(); } return o; });
    const idWins = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(w => !w.isDestroyed() && w.webContents.getURL().startsWith('data:')).map(w => w.getBounds()));
    await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows().find(x => x.webContents.getURL().includes('presenter.html')); w.setBounds({ x: 0, y: 0, width: 1920, height: 1080 }); });

    /* guida */
    const tour = await pr.evaluate(() => !!document.querySelector('.dlg-bg.tour'));
    check('guida mostrata alla prima apertura della presentazione', tour);
    const covered = await pr.evaluate(() => { const s = document.querySelector('.tspot'), c = document.querySelector('.tcard'); return !!s && !!c; });
    check('guida con riquadro evidenziato e scheda', covered);
    let n = 0; const titles = [];
    while (n < 14 && await pr.evaluate(() => !!document.querySelector('.dlg-bg.tour'))) { titles.push(await pr.evaluate(() => document.querySelector('.ttitle').textContent)); await pr.keyboard.press('Enter'); await sleep(250); n++; }
    check('guida in 9 passaggi', n === 9, titles);
    check('guida ricordata come vista', JSON.parse(fs.readFileSync(path.join(data, 'settings.json'), 'utf8')).tourDone === true);
    await pr.keyboard.press('F1'); await sleep(400);
    const again = await pr.evaluate(() => [...document.querySelectorAll('.dlg .btn')].some(b => /Rivedi la guida/.test(b.textContent)));
    check('"Rivedi la guida" nelle scorciatoie', again);
    await pr.keyboard.press('g'); await sleep(600);
    check('la guida si riapre da F1', await pr.evaluate(() => !!document.querySelector('.dlg-bg.tour')));
    await pr.keyboard.press('Escape'); await sleep(300);
    check('Esc salta la guida', !(await pr.evaluate(() => !!document.querySelector('.dlg-bg.tour'))));

    /* numeri identificativi: in basso a sinistra di ogni schermo, mai residui */
    await pr.keyboard.press('F5'); await sleep(1200);
    const idw = await idWins();
    const bl = idw.length === 2 && DISPLAYS.every(d => idw.some(b => b.x >= d.x && b.x <= d.x + 60 && b.y + b.height >= d.y + d.h - 60 && b.y + b.height <= d.y + d.h));
    check('numeri identificativi in basso a sinistra di ogni schermo', bl, idw);
    const dlgBox = await pr.evaluate(() => { const r = document.querySelector('.dlg').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const over = idw.some(b => b.x < dlgBox.x + dlgBox.w && b.x + b.width > dlgBox.x && b.y < dlgBox.y + dlgBox.h && b.y + b.height > dlgBox.y);
    check('i numeri non coprono la finestra di scelta', !over, { dlgBox, idw });
    await pr.keyboard.press('Escape'); await sleep(500);
    check('annullando, nessun numero resta', (await idWins()).length === 0, await idWins());
    // scelta rapida ripetuta: nessun numero deve restare
    let left = 0;
    for (let i = 0; i < 4; i++) {
      await pr.keyboard.press('F5'); await sleep(i % 2 ? 40 : 300);
      if (i % 2) await pr.keyboard.press('Enter'); else await pr.click('.dcard[data-id="2"]', { clickCount: 2 });
      await sleep(1400); left += (await idWins()).length;
      await pr.evaluate(() => onKey('Escape')); await sleep(700);
    }
    check('scelte rapide ripetute: nessun numero resta', left === 0, left);

    /* proiettore su schermo 2, poi inversione */
    await pr.keyboard.press('F5'); await sleep(700); await pr.click('.dcard[data-id="2"]'); await pr.keyboard.press('Enter'); await sleep(1500);
    const a1 = await pr.evaluate(() => ({ open: AUD.open, d: AUD.displayId, p: AUD.presenterDisplay }));
    check('proiettore acceso sullo schermo 2', a1.open && a1.d === 2 && a1.p === 1, a1);
    check('pulsante Inverti visibile con due schermi', await pr.evaluate(() => getComputedStyle(document.getElementById('bSwap')).display !== 'none'));
    await pr.click('#bSwap'); await sleep(2500);
    const a2 = await pr.evaluate(() => ({ open: AUD.open, d: AUD.displayId, p: AUD.presenterDisplay })), b2 = await bounds();
    check('inversione: relatore sullo schermo 2, proiettore sullo schermo 1', a2.open && a2.d === 1 && a2.p === 2 && b2.pres.x >= 1920, { a2, pres: b2.pres });
    await pr.keyboard.press('Control+i'); await sleep(2500);
    const a3 = await pr.evaluate(() => ({ open: AUD.open, d: AUD.displayId, p: AUD.presenterDisplay })), b3 = await bounds();
    check('Ctrl+I inverte di nuovo', a3.open && a3.d === 2 && a3.p === 1 && b3.pres.x < 1920, { a3, pres: b3.pres });
    // proiettore spento: l'inversione sposta il relatore e ricorda lo schermo del proiettore
    await pr.evaluate(() => onKey('Escape')); await sleep(800);
    await pr.click('#bSwap'); await sleep(1500);
    const a4 = await pr.evaluate(() => ({ open: AUD.open, d: AUD.displayId, p: AUD.presenterDisplay }));
    check('proiettore spento: il relatore passa sull\'altro schermo', !a4.open && a4.p === 2 && a4.d === 1, a4);
    await pr.keyboard.press('F5'); await sleep(900);
    const sel = await pr.evaluate(() => (document.querySelector('.dcard.on') || {}).dataset && document.querySelector('.dcard.on').dataset.id);
    check('la scelta propone lo schermo lasciato libero', sel === '1', sel);
    await pr.keyboard.press('Escape'); await sleep(400);
    check('nessun errore JavaScript', errs.length === 0, errs.slice(0, 5));
  } catch (e) { R.ok = false; console.log('ERRORE', e); ghErr('ERRORE ' + (e && e.stack || e)); }
  finally {
    console.log(R.ok ? 'TUTTI I TEST SUPERATI' : 'TEST FALLITI');
    try { await app.evaluate(({ app }) => app.exit(0)); } catch (e) {}
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
    process.exit(R.ok ? 0 : 1);
  }
})();
