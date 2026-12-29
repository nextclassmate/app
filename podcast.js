/* NextClassmate – Podcast: Lernzettel als Gespräch zum Anhören.
   Die Folgen liegen in podcast/<fach>-<id>.m4a und laden erst beim Antippen. Die Stimmen sind künstlich, das steht am Player und in der Datei.
   Neue Folge: Datei ablegen und hier mit ihrer Länge in Sekunden eintragen. */
'use strict';

const POD = {
  'bio/zelle': 251,
  'bio/fotosynthese': 215,
  'chemie/atombau-periodensystem': 215,
  'deutsch/inhaltsangabe': 226,
  'geo/plattentektonik': 221,
  'geschichte/franzoesische-revolution': 227,
  'geschichte/weimarer-republik': 221,
  'lernen/vergessen': 205,
  'physik/stromkreis-widerstand': 230,
  'politik/gesetzgebung': 212,
};
const POD_TEMPO = [1, 1.25, 1.5, 0.8];
const podZeit = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const pod = { ton: null, id: null, tempo: 1, stelle: {} };

function podTon(id) {
  if (pod.id === id) return pod.ton;
  pod.ton?.pause();
  const t = new Audio(`podcast/${id.replace('/', '-')}.m4a`);
  t.preload = 'none'; pod.ton = t; pod.id = id;
  t.addEventListener('loadedmetadata', () => { t.playbackRate = pod.tempo; if (pod.stelle[id]) t.currentTime = pod.stelle[id]; });
  return t;
}
function podEinstieg(id) {
  const lang = POD[id]; if (!lang) return null;
  const titel = wFind(id)?.t || 'Podcast';
  const box = el('section', { class: 'pod', 'aria-label': 'Podcast' });
  const start = el('button', { type: 'button', class: 'pod-an', onclick: () => { spieler(); podTon(id).play().catch(fehler); } }, uiIcon('headphones'), el('span', {}, el('b', {}, 'Als Podcast anhören'), el('small', {}, `${Math.round(lang / 60)} Minuten, mit Fragen zum Mitmachen`)), uiIcon('play'));
  const fehler = (e) => { if (e?.name !== 'AbortError') toast('Der Podcast lädt gerade nicht. Prüf deine Internetverbindung.'); };
  const spieler = () => {
    const t = podTon(id), dauer = () => (Number.isFinite(t.duration) ? t.duration : lang);
    const taste = el('button', { type: 'button', class: 'pod-play', onclick: () => { if (t.paused) t.play().catch(fehler); else t.pause(); } });
    const leiste = el('input', { type: 'range', min: 0, max: Math.round(lang), step: 1, value: 0, 'aria-label': 'Stelle im Podcast' });
    const zeit = el('span', { class: 'pod-zeit' });
    const tempo = el('button', { type: 'button', class: 'pod-klein', onclick: () => { pod.tempo = POD_TEMPO[(POD_TEMPO.indexOf(pod.tempo) + 1) % POD_TEMPO.length]; t.playbackRate = pod.tempo; malen(); } });
    const springe = (s) => { const z = Math.max(0, Math.min(dauer() - 0.5, t.currentTime + s)); t.currentTime = z; malen(); };
    const malen = () => {
      const an = !t.paused, s = t.currentTime || (t.readyState ? 0 : pod.stelle[id] || 0);
      taste.replaceChildren(uiIcon(an ? 'pause' : 'play')); taste.setAttribute('aria-label', an ? 'Pause' : 'Abspielen');
      leiste.value = s; leiste.style.setProperty('--p', `${(s / dauer()) * 100}%`); leiste.setAttribute('aria-valuetext', `${podZeit(s)} von ${podZeit(dauer())}`);
      zeit.textContent = `${podZeit(s)} / ${podZeit(dauer())}`;
      const n = String(pod.tempo).replace('.', ','); tempo.textContent = `${n}×`; tempo.setAttribute('aria-label', `Tempo ${n}-fach, ändern`);
    };
    leiste.addEventListener('input', () => { t.currentTime = +leiste.value; malen(); });
    t.ontimeupdate = () => {
      // Lernzettel verlassen: anhalten und die Stelle merken
      if (!box.isConnected || currentView !== 'wissen') t.pause();
      pod.stelle[id] = t.currentTime; malen();
    };
    t.onplay = t.onpause = malen; t.onended = () => { pod.stelle[id] = 0; t.currentTime = 0; malen(); };
    t.onerror = () => { pod.id = null; box.replaceChildren(start); fehler(); };
    if ('mediaSession' in navigator) {
      const m = navigator.mediaSession;
      if ('MediaMetadata' in window) m.metadata = new MediaMetadata({ title: titel, artist: 'NextClassmate (KI-Stimmen)', artwork: [{ src: 'icons/blau-512.png', sizes: '512x512', type: 'image/png' }] });
      for (const [was, tu] of [['play', () => t.play().catch(fehler)], ['pause', () => t.pause()], ['seekbackward', () => springe(-15)], ['seekforward', () => springe(15)]]) try { m.setActionHandler(was, tu); } catch (e) { /* kennt der Browser nicht */ }
    }
    box.replaceChildren(el('div', { class: 'pod-kopf' }, taste, el('div', {}, el('b', {}, titel), zeit), tempo), leiste,
      el('div', { class: 'pod-fuss' }, el('button', { type: 'button', class: 'pod-klein', 'aria-label': '15 Sekunden zurück', onclick: () => springe(-15) }, '− 15 s'), el('small', {}, 'Mit KI-Stimmen erzeugt'), el('button', { type: 'button', class: 'pod-klein', 'aria-label': '15 Sekunden vor', onclick: () => springe(15) }, '+ 15 s')));
    malen(); taste.focus({ preventScroll: true });
  };
  if (pod.id === id && pod.stelle[id]) spieler(); else box.append(start);
  return box;
}
