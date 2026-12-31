/* NextClassmate – Dranbleiben: Onboarding vor der Anmeldung, Sternebewertung nach fünf Minuten,
   verständliche Fehler, Absturzberichte, anonyme Absprung-Statistik, Feedback, „Willkommen zurück“ */
'use strict';

/* ---------- Anonyme Statistik (nur wenn supabase/statistik.sql ausgeführt wurde) ---------- */
const NC_VER = (document.querySelector('script[src*="app.js"]')?.getAttribute('src').match(/v=([\d.]+)/) || [])[1] || '?';
const ncDevice = () => {
  let d = localStorage.getItem('schulplaner.device');
  if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 36); localStorage.setItem('schulplaner.device', d); }
  return d;
};
// Nutzungsstatistik nur mit Einwilligung (§ 25 TDDDG: die Geräte-Nummer wird auf dem Gerät gespeichert).
// Unter 16 wird nie etwas gesendet (accountsOn() ist dann aus).
const ncStatsOn = () => localStorage.getItem('schulplaner.noStats') === '0' && !(typeof isUnder16 === 'function' && isUnder16());
// Lernzettel zählen erst seit Version 8.6. Wer der Statistik vorher zugestimmt hat, wird dafür noch einmal gefragt.
const ncStatsMehr = () => ncStatsOn() && localStorage.getItem('schulplaner.statsV2') === '1';
const ncGezaehlt = new Set();
function ncZaehl(k, n) { const id = `${k}|${n}`; if (!ncStatsMehr() || ncGezaehlt.has(id)) return; ncGezaehlt.add(id); ncTrack(k, n); }
// Ohne Einwilligung: nur Absturzberichte und selbst abgeschicktes Feedback, mit einer Sitzungs-Nummer,
// die nur im Arbeitsspeicher liegt und beim Schließen der App verschwindet.
const ncSession = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 36);
// Alte Geräte-Nummern ohne Einwilligung (aus Versionen vor 2.99) entfernen
if (!ncStatsOn()) localStorage.removeItem('schulplaner.device');
// Beim Entwickeln auf dem eigenen Rechner geht nichts an den Server, sonst stehen Testfehler im Admin-Board
const ncQ = []; let ncOff = /^(localhost|127\.|\[::1\])/.test(location.hostname);
function ncTrack(k, n, force) {
  if (!ncStatsOn() && !force) return;
  ncQ.push({ k, n: n == null ? null : String(n).slice(0, 300), v: NC_VER, w: typeof currentView === 'string' ? currentView : '' });
  clearTimeout(ncTrack.t); ncTrack.t = setTimeout(ncFlush, 5000);
}
// Eigenes Feedback geht sofort und einzeln raus, damit wir ehrlich sagen können, ob es angekommen ist
async function ncFeedbackSenden(text) {
  if (typeof sb !== 'function' || !ncCanSend() || !navigator.onLine) return false;
  try { await sb('/rest/v1/rpc/log_events', { method: 'POST', body: { pdevice: `s-${ncSession}`, pevents: [{ k: 'feedback', n: text.slice(0, 300), v: NC_VER, w: typeof currentView === 'string' ? currentView : '' }] } }); return true; } catch (e) { return false; }
}
async function ncFlush() {
  if (!ncQ.length || ncOff || typeof sb !== 'function' || typeof accountsOn !== 'function' || !accountsOn() || !navigator.onLine) return;
  const batch = ncQ.splice(0, 40);
  try { await sb('/rest/v1/rpc/log_events', { method: 'POST', body: { pdevice: ncStatsOn() ? ncDevice() : `s-${ncSession}`, pevents: batch }, keepalive: true }); }
  catch (e) { if (e.status === 404 || e.code === 'PGRST202') ncOff = true; else if (ncQ.length < 100) ncQ.unshift(...batch.slice(0, 20)); }
}
addEventListener('pagehide', ncFlush);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ncFlush(); });
const ncOnce = (key, fn) => { const k = `schulplaner.once.${key}`; if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); fn(); return true; };

/* ---------- Fehler: verständlich melden, Bericht speichern ---------- */
function ncCrash(msg, src) {
  if (/JSON/.test(msg)) msg = String(msg).replace(/(["'“„`]).*["'”“`]/s, '$1…$1'); // Beim Lesen kaputter Daten zitiert der Browser sie. Das darf nicht in den Bericht
  let list = []; try { list = JSON.parse(localStorage.getItem('schulplaner.crashes')) || []; } catch (e) { list = []; }
  list.unshift({ at: new Date().toISOString(), msg: String(msg).slice(0, 200), src: String(src || '').slice(0, 120), v: NC_VER, view: typeof currentView === 'string' ? currentView : '' });
  localStorage.setItem('schulplaner.crashes', JSON.stringify(list.slice(0, 20)));
  ncTrack('crash', `${String(msg).slice(0, 200)} @ ${src || ''}`, true);
  if (!ncCrash.shown && typeof toast === 'function') { ncCrash.shown = true; toast('Hoppla, da hat etwas nicht geklappt 🦡 Deine Daten sind sicher. Wenn etwas hängt, lade die Seite neu.'); }
}
addEventListener('error', (e) => { if (!e.message || /ResizeObserver loop/.test(e.message)) return; ncCrash(e.message, `${(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno}`); });
addEventListener('unhandledrejection', (e) => { const r = e.reason; if (r && typeof r === 'object' && 'status' in r) return; if (r?.name === 'AbortError' || r?.name === 'NotAllowedError') return; ncCrash(r?.message || String(r), 'promise'); });
addEventListener('offline', () => toast?.('📡 Du bist offline. Alles auf deinem Gerät funktioniert weiter. Wetter und Bestenliste kommen zurück, sobald du wieder Netz hast.'));
addEventListener('online', () => { toast?.('✅ Wieder online'); ncFlush(); });

/* ---------- Leere Seiten: mit Beispiel und klarem nächsten Schritt ---------- */
function ncEmpty(icon, title, text, examples, btn) {
  return el('div', { class: 'empty-state nc-empty' },
    el('div', { class: 'nc-empty-ic' }, icon), el('b', {}, title), el('p', { class: 'muted small' }, text),
    examples?.length ? el('div', { class: 'nc-example', 'aria-label': 'Beispiel' }, el('span', { class: 'nc-ex-tag' }, 'Beispiel'), ...examples.map((x) => el('div', { class: 'nc-ex-row' }, x))) : null,
    btn ? el('button', { class: 'btn primary', onclick: () => document.getElementById('add-btn')?.click() }, btn) : null);
}

/* ---------- Onboarding vor der Anmeldung: erst den Nutzen zeigen ---------- */
function ncOnboarding() {
  const sheet = document.querySelector('#login .login-sheet'), form = document.getElementById('login-account');
  if (!sheet || !form || document.getElementById('nc-onb')) return;
  const tryBtn = el('button', { class: 'login-btn primary nc-try', type: 'button', onclick: () => { ncTrack('login', 'try_first'); document.getElementById('login-local')?.click(); } }, 'Ohne Anmeldung loslegen');
  sheet.insertBefore(el('div', { id: 'nc-onb', class: 'nc-onb' },
    el('p', { class: 'nc-claim' }, 'Lernzettel zu 27 Fächern, Aufgaben mit Lösungsweg und dein Stundenplan. Kostenlos und ohne Werbung.'),
    tryBtn, el('p', { class: 'nc-or' }, 'Oder mit Konto, dann ist alles auf jedem Gerät da:')), form);
  ncTrack('onboard', 'slide_1');
}

/* ---------- Erster Erfolg: erst danach fragt die App nach Erinnerungen (maybeAskNotify in app.js) ---------- */
function ncWin(reason) {
  if (!localStorage.getItem('schulplaner.firstwin')) { localStorage.setItem('schulplaner.firstwin', new Date().toISOString()); ncTrack('first_win', reason || ''); }
}
let ncGefragt = false; // höchstens eine Frage (Statistik oder Sterne) pro Besuch
const ncStatsFrage = () => localStorage.getItem('schulplaner.noStats') == null || (ncStatsOn() && localStorage.getItem('schulplaner.statsV2') == null);
// Einmal freundlich fragen, ob man die Nutzungsstatistik teilen möchte (Einwilligung, Standard: aus)
function ncAskStats() {
  if (ncGefragt || !ncStatsFrage() || !ncCanSend()) return;
  // Nur auf „Heute“ und wenn sonst nichts offen ist, damit die Frage niemanden beim Lernen stört
  if (currentView !== 'today' || ncBusy() || document.hidden || document.activeElement?.matches('input, textarea, select, [contenteditable]')) { clearTimeout(ncAskStats.t); ncAskStats.t = setTimeout(ncAskStats, 15000); return; }
  ncGefragt = true;
  const schon = ncStatsOn();
  const dlg = el('dialog', { class: 'nc-sheet' });
  const answer = (yes) => { if (!schon) localStorage.setItem('schulplaner.noStats', yes ? '0' : '1'); localStorage.setItem('schulplaner.statsV2', yes ? '1' : '0'); if (yes) toast?.('Danke, das hilft uns sehr 💜'); dlg.close(); };
  dlg.append(el('div', { class: 'nc-sheet-in' },
    el('div', { class: 'nc-grab', 'aria-hidden': 'true' }), el('div', { class: 'nc-big' }, '📊'), el('h2', { tabindex: '-1', autofocus: '', style: 'outline:0' }, schon ? 'Dürfen wir auch Lernzettel zählen?' : 'Hilfst du uns, die App noch besser zu machen?'),
    el('p', { class: 'muted small' }, schon ? 'Du teilst schon deine Nutzungsstatistik, danke! Neu dazu kommen würde, welche Lernzettel du öffnest. Sagst du Nein, bleibt alles wie bisher. Ausschalten kannst du die Statistik jederzeit in den Einstellungen unter „App verbessern“. ' : 'Es wäre cool, wenn du teilst, was du in der App benutzt. So sehen wir, was gut ankommt und was wir verbessern sollten. Ohne Namen, ohne Noten und ohne deine Einträge.'),
    el('p', { class: 'muted small' }, schon ? '' : 'Geschickt wird, welche Bereiche, Lernzettel und Schritte du nutzt, mit einer zufälligen Geräte-Nummer an unseren Server in der EU. Das ist freiwillig, und du kannst es in den Einstellungen unter „App verbessern“ jederzeit ausschalten. ',
      el('a', { href: 'rechtliches.html#datenschutz', target: '_blank', rel: 'noopener' }, 'Mehr dazu')),
    el('div', { class: 'row gap' }, el('button', { class: 'btn grow', onclick: () => answer(false) }, 'Nein, danke'), el('button', { class: 'btn grow', onclick: () => answer(true) }, 'Ja, gerne'))));
  dlg.addEventListener('cancel', (e) => e.preventDefault());
  dlg.addEventListener('close', () => setTimeout(() => dlg.remove(), 300));
  document.body.append(dlg); dlg.showModal();
}
ncDanach(() => { if (typeof earnTrophy !== 'function') return; const orig = earnTrophy; earnTrophy = function (n, reason) { const got = orig(n, reason); if (got > 0) ncWin(reason); return got; }; });

function ncBusy() { return currentView === 'schnell' || document.querySelector('dialog[open]') || !document.getElementById('tutorial')?.hidden || document.body.classList.contains('logged-out') || (typeof sp !== 'undefined' && ((sp.game && !sp.game.over) || (sp.cool?.id && !sp.cool.over))); }

/* ---------- Sternebewertung: nach fünf Minuten in der App, nur für uns (steht im Admin-Board unter „Feedback“) ----------
   Auf dem Gerät gemerkt wird nur, was jemand selbst antippt (§ 25 Abs. 2 Nr. 2 TDDDG), unter schulplaner.sterne: „ja“ = abgeschickt,
   „nein“ = „Nicht mehr fragen“, ein Tag = „In einer Woche fragen“. Wer das Fenster nur schließt, hinterlässt nichts und wird beim nächsten Besuch gefragt.
   Verschickt wird sie als Feedback mit dem Anfang „sterne4: “, das liest admin/admin.js wieder aus.
   Unter 16 kommt die Frage nie, denn dort schickt die App nichts an den Server. */
const STERNE_KEY = 'schulplaner.sterne', STERNE_NACH = 5 * 60, STERNE_WORT = ['', 'Gar nicht gut', 'Nicht so gut', 'Ganz okay', 'Gut', 'Richtig gut'];
function ncSterneDarf() {
  const s = localStorage.getItem(STERNE_KEY);
  return !ncGefragt && s !== 'ja' && s !== 'nein' && (!s || todayIso() >= s) && ncCanSend() && localStorage.getItem('schulplaner.age') === 'ok';
}
// Nur auf ruhigen Übersichten, nie mitten in einer Aufgabe, einem Spiel oder beim Tippen
const ncSterneStoert = () => !['today', 'homework', 'timetable', 'grades', 'lernplan', 'dateien', 'settings'].includes(currentView) || ncBusy() || document.hidden || !navigator.onLine || !!document.activeElement?.matches('input, textarea, select, [contenteditable]');
let ncSekunden = 0; // steht nur im Arbeitsspeicher und zählt nur, solange die App zu sehen ist
const ncSterneUhr = setInterval(() => {
  if (document.hidden || document.body.classList.contains('logged-out')) return;
  ncSekunden += 5;
  if (ncSekunden < STERNE_NACH) return;
  if (!ncSterneDarf()) { clearInterval(ncSterneUhr); return; }
  if (!ncSterneStoert()) { clearInterval(ncSterneUhr); ncAskSterne(); }
}, 5000);
function ncAskSterne() {
  ncGefragt = true;
  const dlg = el('dialog', { class: 'nc-sheet', 'aria-labelledby': 'nc-st-titel' });
  let wert = 0;
  const merken = (was) => { localStorage.setItem(STERNE_KEY, was); dlg.close(); };
  const wort = el('p', { class: 'nc-st-wort', 'aria-hidden': 'true' }, 'Tipp auf einen Stern');
  const reihe = el('div', { class: 'nc-sterne', role: 'radiogroup', 'aria-label': 'Sterne' }, [1, 2, 3, 4, 5].map((n) => el('label', {},
    el('input', { type: 'radio', name: 'nc-stern', value: n, 'aria-label': `${n} ${n === 1 ? 'Stern' : 'Sterne'}, ${STERNE_WORT[n]}`, onchange: () => {
      wert = n; wort.textContent = STERNE_WORT[n]; mehr.hidden = false; senden.disabled = false;
      [...reihe.children].forEach((l, i) => l.classList.toggle('an', i < n));
    } }), uiIcon('star'))));
  const text = el('textarea', { rows: 3, maxlength: 280, class: 'nc-ta', id: 'nc-st-text', placeholder: 'Zum Beispiel: Mir fehlt …' });
  const mehr = el('div', { class: 'nc-st-mehr', hidden: true }, el('label', { for: 'nc-st-text' }, 'Was sollen wir verbessern? ', el('span', { class: 'muted' }, '(freiwillig)')), text,
    el('p', { class: 'muted small' }, 'Bitte nichts Privates: keine Namen, keine Kontaktdaten, nichts über Gesundheit, Familie oder andere Leute.'));
  const senden = el('button', { class: 'btn primary wide-btn', disabled: true, onclick: async () => {
    const privat = ncPrivat(text.value);
    if (privat) { fehler.textContent = ncPrivatText(privat); text.focus(); return; }
    fehler.textContent = ''; senden.disabled = true; senden.textContent = 'Wird gesendet …';
    const ok = await ncFeedbackSenden(`sterne${wert}: ${text.value.trim()}`);
    if (ok) { merken('ja'); toast('Danke! Deine Bewertung ist angekommen.'); return; }
    senden.disabled = false; senden.textContent = 'Abschicken';
    fehler.textContent = 'Das hat nicht geklappt. Versuch es gleich nochmal.';
  } }, 'Abschicken');
  const fehler = el('p', { class: 'small nc-st-fehler', role: 'alert' });
  dlg.append(el('div', { class: 'nc-sheet-in' },
    el('div', { class: 'nc-grab', 'aria-hidden': 'true' }), el('h2', { id: 'nc-st-titel', tabindex: '-1', autofocus: '', style: 'outline:0' }, 'Wie findest du NextClassmate?'),
    reihe, wort, mehr, fehler, senden,
    el('div', { class: 'row gap' },
      el('button', { class: 'btn nc-later grow', onclick: () => { const d = new Date(); d.setDate(d.getDate() + 7); merken(iso(d)); } }, 'In einer Woche fragen'),
      el('button', { class: 'btn nc-later grow', onclick: () => merken('nein') }, 'Nicht mehr fragen')),
    el('p', { class: 'muted small' }, 'Freiwillig und ohne deinen Namen. Nur wir sehen deine Bewertung. Damit wir nicht noch einmal fragen, merkt sich die App deine Wahl auf diesem Gerät. ', el('a', { href: 'rechtliches.html#sterne', target: '_blank', rel: 'noopener' }, 'Mehr dazu'))));
  dlg.addEventListener('close', () => setTimeout(() => dlg.remove(), 300));
  document.body.append(dlg); dlg.showModal();
}

/* ---------- Feedback in der App (anonym), E-Mail bleibt als Alternative ---------- */
// Kontaktdaten und eigene Namen gehören nicht ins anonyme Feedback. Geprüft wird nur auf dem Gerät, vor dem Abschicken
const ncPrivat = (t) => (/\S+@\S+\.\w{2,}/.test(t) ? 'eine E-Mail-Adresse' : /(^|\s)@[\w.]{3,}/.test(t) ? 'einen Profilnamen' : /(^|[^\d.,])(\+|0)\d[\d\s/().-]{5,}\d/.test(t.replace(/\b\d{1,2}\.\d{1,2}\.(\d{4}|\d{2})?/g, '')) ? 'eine Telefonnummer' : /\b(ich hei(ß|ss)e|mein name ist)\s+\S/i.test(t) ? 'deinen Namen' : '');
const ncPrivatText = (was) => `Dein Text enthält wohl ${was}. Lösch das bitte, dann kannst du ihn abschicken.`;
const ncCanSend = () => !ncOff && typeof accountsOn === 'function' && accountsOn();
function ncFeedbackForm(dlg, mood, onDone) {
  const ta = el('textarea', { rows: 4, maxlength: 280, placeholder: mood === 'bug' ? 'Was ist passiert? Wo hast du getippt?' : 'Was sollen wir besser machen? Was fehlt dir?', class: 'nc-ta' });
  const withCrash = el('input', { type: 'checkbox', checked: true, id: 'nc-crash' });
  dlg.replaceChildren(el('div', { class: 'nc-sheet-in' },
    el('div', { class: 'nc-grab', 'aria-hidden': 'true' }), el('h2', {}, mood === 'bug' ? '🐞 Fehler melden' : '💬 Dein Feedback'),
    el('p', { class: 'muted small' }, ncCanSend() ? 'Ohne Namen: Wir sehen nicht, wer es geschickt hat. Bitte schreib keine persönlichen Daten hinein.' : 'Schreib uns einfach eine E-Mail. Dein E-Mail-Programm öffnet sich mit deinem Text.'),
    ta, el('label', { class: 'nc-check' }, withCrash, ' Technische Infos mitschicken (Version, letzte Fehlermeldung)'),
    el('div', { class: 'row gap' },
      ncCanSend() && el('button', { class: 'btn primary grow', onclick: async (ev) => {
        const knopf = ev.currentTarget, txt = ta.value.trim(); if (!txt) { ta.focus(); toast?.('Schreib kurz, was dir auffällt 🙂'); return; }
        if (ncPrivat(txt)) { ta.focus(); toast?.(ncPrivatText(ncPrivat(txt))); return; }
        let crash = ''; if (withCrash.checked) { try { const c = (JSON.parse(localStorage.getItem('schulplaner.crashes')) || [])[0]; if (c) crash = ` | Fehler: ${c.msg} @ ${c.src}`; } catch (e) { /* egal */ } }
        knopf.disabled = true; knopf.textContent = 'Wird gesendet …';
        const ok = await ncFeedbackSenden(`${mood}: ${txt}${crash}`); knopf.disabled = false; knopf.textContent = 'Abschicken';
        if (ok) { toast?.('Danke! Dein Feedback ist angekommen.'); onDone(); } else toast?.('Das hat nicht geklappt. Dein Text ist noch da. Versuch es gleich nochmal oder schick ihn per E-Mail.');
      } }, 'Abschicken'),
      el('button', { class: ncCanSend() ? 'btn' : 'btn primary grow', onclick: () => { const body = `${ta.value}\n\n---\nVersion: ${NC_VER}\nGerät: ${navigator.userAgent}`; location.href = `mailto:moldoc.kontakt@icloud.com?subject=${encodeURIComponent('NextClassmate: Feedback')}&body=${encodeURIComponent(body)}`; onDone(); } }, 'Per E-Mail')),
    el('button', { class: 'btn nc-later', onclick: onDone }, 'Abbrechen')));
  setTimeout(() => ta.focus(), 100);
}
function ncOpenFeedback(mood = 'idea') {
  const dlg = el('dialog', { class: 'nc-sheet' }); document.body.append(dlg);
  const close = () => { dlg.close(); setTimeout(() => dlg.remove(), 300); };
  ncFeedbackForm(dlg, mood, close); dlg.showModal(); dlg.addEventListener('close', () => setTimeout(() => dlg.remove(), 300));
}
(function ncFeedbackButtons() {
  const old = document.getElementById('feedback-btn');
  if (old) { const b = old.cloneNode(true); old.replaceWith(b); b.addEventListener('click', () => ncOpenFeedback('idea')); }
  // Immer erreichbar: „Feedback geben“ im Menü
  // Statistik abschalten können (Einstellungen)
  const legal = document.getElementById('legal-card');
  if (legal) {
    const young = typeof isUnder16 === 'function' && isUnder16();
    const cb = el('input', { type: 'checkbox', class: 'switch', checked: ncStatsOn(), disabled: young, onchange: (e) => { if (e.target.checked) { localStorage.setItem('schulplaner.noStats', '0'); localStorage.setItem('schulplaner.statsV2', '1'); } else { localStorage.setItem('schulplaner.noStats', '1'); localStorage.removeItem('schulplaner.device'); } toast?.(e.target.checked ? 'Danke, das hilft uns, die App besser zu machen 💜' : 'Okay, die Nutzungsstatistik ist aus.'); } });
    legal.after(el('p', { class: 'ui-label' }, 'App verbessern'), el('div', { class: 'ui-group' },
      el('label', { class: 'ui-row' }, uiTile('chart-column', 'var(--blue)'), el('span', { class: 'ui-row-t' }, el('b', {}, 'Nutzungsstatistik teilen'),
        el('small', {}, young ? 'Unter 16 wird keine Nutzungsstatistik gesendet.' : 'Welche Bereiche, Lernzettel und Schritte du nutzt, mit einer zufälligen Geräte-Nummer. Ohne Namen, ohne Inhalte. Freiwillig, jederzeit abschaltbar.')), cb),
      el('p', { class: 'set-note' }, 'Absturzberichte (Fehlermeldung, Datei, App-Version) werden ab 16 ohne Geräte-Nummer gesendet, damit wir Fehler beheben können. ', el('a', { href: 'rechtliches.html#datenschutz', target: '_blank', rel: 'noopener' }, 'Mehr dazu'))));
  }
})();

/* ---------- Tutorial- und Anmelde-Schritte zählen (wo springen Leute ab?) ---------- */
(function ncHooks() {
  if (typeof showTutorial === 'function') { const o = showTutorial; showTutorial = function (fromStart = true) { const r = o.call(this, fromStart); ncTrack('tutorial', `step_${(typeof tutStep === 'number' ? tutStep : 0) + 1}`); return r; }; }
  if (typeof endTutorial === 'function') { const o = endTutorial; endTutorial = function (...a) { ncTrack('tutorial', `end_at_${(typeof tutStep === 'number' ? tutStep : 0) + 1}`); return o.apply(this, a); }; }
  if (typeof showLogin === 'function') { const o = showLogin; showLogin = function (...a) { const r = o.apply(this, a); ncOnboarding(); ncOnce('login_shown', () => ncTrack('login', 'shown')); return r; }; }
  document.getElementById('login-local')?.addEventListener('click', () => ncTrack('login', 'local'));
  document.getElementById('login-account')?.addEventListener('submit', () => ncTrack('login', 'account_submit'));
  if (typeof showView === 'function') { const o = showView; showView = function (name, ...a) { const r = o.call(this, name, ...a); const k = `schulplaner.v.${todayIso?.() || ''}`; let s = []; try { s = JSON.parse(sessionStorage.getItem(k)) || []; } catch (e) { s = []; } if (!s.includes(name)) { s.push(name); sessionStorage.setItem(k, JSON.stringify(s)); ncTrack('view', name); } return r; }; }
})();

/* ---------- Beim Öffnen einmal nach der Statistik fragen. Beim allerersten Mal noch nicht, da gibt es genug zu lesen ---------- */
if (localStorage.getItem('schulplaner.firstOpen')) {
  setTimeout(ncAskStats, 4000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(ncAskStats.t); ncAskStats.t = setTimeout(ncAskStats, 4000); } });
}

/* ---------- Jeden Tag: öffnen zählen, am nächsten Tag „Willkommen zurück“ ---------- */
(function ncDaily() {
  const today = typeof todayIso === 'function' ? todayIso() : new Date().toISOString().slice(0, 10);
  const first = localStorage.getItem('schulplaner.firstOpen') || (localStorage.setItem('schulplaner.firstOpen', today), today);
  const last = localStorage.getItem('schulplaner.lastOpen');
  if (last !== today) {
    localStorage.setItem('schulplaner.lastOpen', today);
    ncTrack('open', first === today ? 'day1' : 'return');
    const days = Math.round((new Date(today) - new Date(first)) / 864e5);
    if (days === 1) ncTrack('day2', '');
    if (days === 7) ncTrack('day8', '');
    if (last && !document.body.classList.contains('logged-out')) setTimeout(() => {
      if (document.body.classList.contains('logged-out')) return;
      const st = typeof streak === 'function' ? streak() : 0;
      const open = (state?.homework || []).filter((h) => !h.done).length;
      toast?.(st >= 2 ? `🔥 ${st} Tage in Folge! Schön, dass du wieder da bist.` : `🦡 Willkommen zurück! ${open ? `Du hast ${open} offene ${open === 1 ? 'Aufgabe' : 'Aufgaben'}.` : 'Heute schon ein Quiz?'}`);
    }, 2500);
  }
})();

/* ---------- Ladebildschirm ausblenden, sobald das erste Bild gezeichnet ist (aufgerufen am Ende von app.js) ---------- */
function ncBootDone() {
  const b = document.getElementById('nc-boot'); if (!b) return;
  // Beim Ausblenden lässt sich die App darunter schon bedienen
  b.classList.add('done'); setTimeout(() => b.remove(), 260);
}
if (!document.getElementById('login')?.hidden) ncOnboarding();
