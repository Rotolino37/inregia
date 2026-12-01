'use strict';
/*
 * Assembla InRegia per Linux x64 o macOS (arm64/x64) a partire dal runtime Electron ufficiale.
 *   Linux: dist/InRegia-linux-x64.tar.gz       (cartella InRegia/ con l'eseguibile "inregia")
 *   macOS: dist/InRegia-mac-<arch>.zip         (InRegia.app, firma ad-hoc)
 * Uso: node tools/package-unix.js linux|mac [arm64|x64]
 * Il motore di conversione è il LibreOffice del sistema (non incluso).
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const DIST = path.join(ROOT, 'dist');
const pkg = JSON.parse(fs.readFileSync(path.join(APP, 'package.json'), 'utf8'));
const EV = pkg.devDependencies.electron.replace(/^[^\d]*/, '');
const target = process.argv[2];
const arch = process.argv[3] || (target === 'mac' ? 'arm64' : 'x64');
if (!['linux', 'mac'].includes(target) || !['x64', 'arm64'].includes(arch)) { console.error('Uso: node tools/package-unix.js linux|mac [arm64|x64]'); process.exit(2); }

function get(url, file) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': 'inregia-build' } }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { r.resume(); return get(r.headers.location, file).then(res, rej); }
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode + ' ' + url)); }
      const w = fs.createWriteStream(file); r.pipe(w); w.on('close', res); w.on('error', rej);
    }).on('error', rej);
  });
}
const sh = (c, o) => cp.execSync(c, Object.assign({ stdio: 'inherit' }, o));
function copy(src, dst, filter) {
  const st = fs.statSync(src);
  if (st.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const e of fs.readdirSync(src)) { const s = path.join(src, e); if (!filter || filter(s)) copy(s, path.join(dst, e), filter); } }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}
function fillApp(dst) {
  fs.mkdirSync(dst, { recursive: true });
  const mods = fs.readdirSync(APP).filter(f => f.endsWith('.js'));
  for (const e of [...mods, 'ui', 'assets']) copy(path.join(APP, e), path.join(dst, e));
  for (const m of mods) for (const r of fs.readFileSync(path.join(APP, m), 'utf8').matchAll(/require\('\.\/([^']+)'\)/g)) {
    const f = path.join(dst, r[1].endsWith('.js') ? r[1] : r[1] + '.js');
    if (!fs.existsSync(f)) throw new Error('Modulo mancante nel pacchetto: ' + r[1]);
  }
  fs.writeFileSync(path.join(dst, 'package.json'), JSON.stringify({ name: pkg.name, productName: pkg.productName, version: pkg.version, main: 'main.js', license: pkg.license }, null, 1));
  const list = cp.execSync('npm ls --omit=dev --parseable --all', { cwd: APP, encoding: 'utf8' }).split(/\r?\n/).filter(p => p && p !== APP && p.includes('node_modules'));
  for (const p of list) {
    const rel = path.relative(APP, p);
    if (/pdfjs-dist$/.test(p)) {
      for (const f of ['package.json', 'LICENSE', 'build/pdf.min.js', 'build/pdf.worker.min.js']) { const s = path.join(p, f); if (fs.existsSync(s)) copy(s, path.join(dst, rel, f)); }
    } else copy(p, path.join(dst, rel), s => !/[\\/](test|tests|docs|\.github)$/.test(s));
  }
}

(async () => {
  fs.mkdirSync(DIST, { recursive: true });
  const plat = target === 'mac' ? 'darwin' : 'linux';
  const ez = path.join(DIST, `electron-v${EV}-${plat}-${arch}.zip`);
  if (!fs.existsSync(ez)) { console.log('Download Electron', EV, plat, arch); await get(`https://github.com/electron/electron/releases/download/v${EV}/electron-v${EV}-${plat}-${arch}.zip`, ez); }
  const work = path.join(DIST, `unix-${target}-${arch}`);
  fs.rmSync(work, { recursive: true, force: true }); fs.mkdirSync(work, { recursive: true });
  sh(`unzip -q -o "${ez}" -d "${work}"`);

  if (target === 'linux') {
    const out = path.join(DIST, 'InRegia'); fs.rmSync(out, { recursive: true, force: true });
    fs.renameSync(work, out);
    fs.renameSync(path.join(out, 'electron'), path.join(out, 'inregia'));
    fs.rmSync(path.join(out, 'resources', 'default_app.asar'), { force: true });
    for (const f of fs.readdirSync(path.join(out, 'locales'))) if (!/^(it|en-US)\.pak$/.test(f)) fs.unlinkSync(path.join(out, 'locales', f));
    fillApp(path.join(out, 'resources', 'app'));
    fs.copyFileSync(path.join(ROOT, 'LICENSE.md'), path.join(out, 'LICENSE.InRegia.md'));
    fs.copyFileSync(path.join(APP, 'assets', 'icon.png'), path.join(out, 'inregia.png'));
    fs.writeFileSync(path.join(out, 'inregia.desktop'), '[Desktop Entry]\nType=Application\nName=InRegia\nComment=PowerPoint dal vivo con relatore, proiettore e musica\nExec=sh -c \'cd "$(dirname "$(readlink -f "%k")")" && ./inregia --no-sandbox\'\nIcon=inregia\nCategories=Office;Presentation;\nTerminal=false\n');
    fs.writeFileSync(path.join(out, 'LEGGIMI.txt'), 'InRegia per Linux\n\nRichiede LibreOffice per importare le presentazioni: sudo apt install libreoffice-impress\nAvvio: ./inregia   (se il sistema blocca la sandbox: ./inregia --no-sandbox)\n');
    const tgz = path.join(DIST, 'InRegia-linux-x64.tar.gz'); fs.rmSync(tgz, { force: true });
    sh(`tar -czf "${tgz}" -C "${DIST}" InRegia`);
    console.log('OK', tgz, (fs.statSync(tgz).size / 1048576).toFixed(1) + ' MB');
  } else {
    const app = path.join(work, 'InRegia.app');
    fs.renameSync(path.join(work, 'Electron.app'), app);
    const macos = path.join(app, 'Contents', 'MacOS'); fs.renameSync(path.join(macos, 'Electron'), path.join(macos, 'InRegia'));
    const res = path.join(app, 'Contents', 'Resources');
    fs.rmSync(path.join(res, 'default_app.asar'), { force: true });
    fillApp(path.join(res, 'app'));
    // icona .icns da icon.png (iconutil esiste solo su macOS)
    const set = path.join(work, 'inregia.iconset'); fs.mkdirSync(set);
    for (const s of [16, 32, 64, 128, 256, 512]) {
      sh(`sips -z ${s} ${s} "${path.join(APP, 'assets', 'icon.png')}" --out "${path.join(set, `icon_${s}x${s}.png`)}"`, { stdio: 'ignore' });
      if (s <= 256) sh(`sips -z ${s * 2} ${s * 2} "${path.join(APP, 'assets', 'icon.png')}" --out "${path.join(set, `icon_${s}x${s}@2x.png`)}"`, { stdio: 'ignore' });
    }
    sh(`iconutil -c icns "${set}" -o "${path.join(res, 'inregia.icns')}"`);
    fs.rmSync(path.join(res, 'electron.icns'), { force: true });
    const plist = path.join(app, 'Contents', 'Info.plist');
    let p = fs.readFileSync(plist, 'utf8');
    const set1 = (k, v) => { p = p.replace(new RegExp(`(<key>${k}</key>\\s*<string>)[^<]*(</string>)`), `$1${v}$2`); };
    set1('CFBundleName', 'InRegia'); set1('CFBundleDisplayName', 'InRegia'); set1('CFBundleExecutable', 'InRegia');
    set1('CFBundleIdentifier', 'io.github.rotolino37.inregia'); set1('CFBundleIconFile', 'inregia.icns');
    set1('CFBundleShortVersionString', pkg.version); set1('CFBundleVersion', pkg.version);
    fs.writeFileSync(plist, p);
    fs.copyFileSync(path.join(ROOT, 'LICENSE.md'), path.join(res, 'LICENSE.InRegia.md'));
    sh(`codesign --force --deep --sign - "${app}"`);
    const zip = path.join(DIST, `InRegia-mac-${arch}.zip`); fs.rmSync(zip, { force: true });
    sh(`ditto -c -k --keepParent "${app}" "${zip}"`);
    console.log('OK', zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
  }
})().catch(e => { console.error(e); process.exit(1); });
