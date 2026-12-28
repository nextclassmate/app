// Neue Version setzen: node werkzeuge/version.cjs 4.1
// Trägt die Nummer in index.html und sw.js ein und schreibt in sw.js die Liste der Dateien neu,
// die offline da sein müssen, mit einer Prüfsumme je Datei. Immer als Letztes laufen lassen: Wer danach noch eine Datei ändert, ruft es noch einmal auf. Danach in den Einstellungen (index.html) prüfen, ob die Nummer stimmt.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), v = process.argv[2];
if (!/^\d+\.\d+(\.\d+)?$/.test(v || '')) { console.error('Aufruf: node werkzeuge/version.cjs 4.1'); process.exit(1); }
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), write = (f, t) => fs.writeFileSync(path.join(root, f), t);
const dir = (d, re) => fs.readdirSync(path.join(root, d)).filter((f) => re.test(f)).sort().map((f) => `./${d}/${f}`);

let html = read('index.html').replace(/(\.(?:js|css))\?v=[\d.]+/g, `$1?v=${v}`);
html = html.replace(/(NextClassmate · Version )[\d.]+/, `$1${v}`);
// Alle Dateien, die sofort gebraucht werden, stehen oben noch einmal zum gleichzeitigen Laden. type="spaeter" gehört nicht dazu (laden.js)
const sofort = [...html.matchAll(/<(?:link rel="stylesheet" href|script src)="([\w-]+\.(js|css)\?v=[\d.]+)"/g)].map((m) => `  <link rel="preload" as="${m[2] === 'js' ? 'script' : 'style'}" href="${m[1]}">\n`);
html = html.replace(/(<!-- vorab -->\n)[\s\S]*?( *<!-- \/vorab -->)/, (_, a, b) => a + sofort.join('') + b);
write('index.html', html);

const shell = ['./', './index.html',
  ...[...html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css)\?v=[\d.]+)"/g)].map((m) => `./${m[1]}`),
  `./wissen/index.json?v=${v}`, ...dir('wissen', /\.md$/).filter((f) => !f.endsWith('FORMAT.md')).map((f) => `${f}?v=${v}`),
  ...dir('img/fach', /\.webp$/), ...dir('img/nico-2', /\.webp$/), ...dir('img/nico-2/gross', /\.webp$/), ...['morgens', 'unterricht', 'schulaus', 'wochenende', 'ferien'].flatMap((s) => dir('img/nico-2/szene/' + s, /\.webp$/)), ...dir('img/marke', /\.webp$/), ...dir('img/fokus', /\.webp$/), ...dir('vendor/fonts', /\.(woff2|ttf)$/),
  './vendor/katex/katex.min.css', './vendor/katex/katex.min.js', './vendor/katex/mhchem.min.js',
  ...dir('vendor/katex/fonts', /(Main|Math|Size\d|AMS)-.*\.woff2$/),
  './vendor/patrick-hand/patrick-hand-latin-400-normal.woff2', './vendor/mathjs/math.min.js?v=15.3.0', './vendor/qr/qrcode.min.js?v=2.0.4', './vendor/qr/jsqr.min.js?v=1.4.0', './vendor/flags/TwemojiCountryFlags.woff2',
  './rechtliches.html', './umzug.html', './umzug.js?v=1', './manifest.webmanifest', './icons/blau-192.png', './icons/blau-512.png', './icons/blau-apple-180.png', './icons/blau-klein-96.png', './icons/blau-favicon-48.png', './icons/nc-badge-96.png'];
// Prüfsumme des Inhalts: Damit holt sw.js bei einer neuen Version nur die geänderten Dateien
const summe = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f === './' ? 'index.html' : f.replace(/\?.*/, '')))).digest('hex').slice(0, 10);
const missing = shell.map((f) => f.replace(/\?.*/, '')).filter((f) => f !== './' && !fs.existsSync(path.join(root, f)));
if (missing.length) { console.error('Fehlt:', missing.join(', ')); process.exit(1); }
write('sw.js', read('sw.js').replace(/const VERSION = 'v[\d.]+'/, `const VERSION = 'v${v}'`)
  .replace(/const SHELL = \[[\s\S]*?\n\];/, `const SHELL = [\n${[...new Set(shell)].map((f) => `  ['${f}', '${summe(f)}'],`).join('\n')}\n];`));
const kb = Math.round([...new Set(shell)].reduce((n, f) => n + (f === './' ? 0 : fs.statSync(path.join(root, f.replace(/\?.*/, ''))).size), 0) / 1024);
console.log(`Version ${v}, ${new Set(shell).size} Dateien offline, ${kb} KB`);
