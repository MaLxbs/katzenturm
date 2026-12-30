'use strict';
/* Lässt die Katzen sprechen: Sprachausgabe des Geräts, je Satzteil mit eigenem Tempo und eigener Tonhöhe, damit die Betonung sitzt.
   Kann das Gerät kein Deutsch vorlesen, miauen die Katzen im Takt der Silben. */
const Stimme = (() => {
  const ss = window.speechSynthesis, U = window.SpeechSynthesisUtterance; let taugt = !!(ss && U), geweckt = false, lauf = 0, gestartet = false, wer = {}, halten = [];
  const WUNSCH = { avi: /grandpa|opa|großvater|markus|martin|viktor|yannick|conrad|stefan|male|mann/i, kaya: /grandma|oma|großmutter|petra|helga|hedda|katja|vicki/i, maja: /anna|sandy|flo|marlene|katja|google/i };
  function sammeln() {
    if (!ss || !U) return; const alle = ss.getVoices(), de = alle.filter(v => /^de([-_]|$)/i.test(v.lang)); if (alle.length) taugt = de.length > 0; if (!de.length) return;
    const guete = v => (/premium|enhanced|erweitert|natural|neural|google/i.test(v.name) ? 2 : 0) + (/de[-_]de/i.test(v.lang) ? 1 : 0); de.sort((a, b) => guete(b) - guete(a)); const frei = [...de];
    for (const k of ['avi', 'kaya', 'maja']) { const v = frei.find(x => WUNSCH[k].test(x.name) && !(k === 'avi' && /female/i.test(x.name))) || frei[0] || de[0]; wer[k] = v; if (frei.length > 1) frei.splice(frei.indexOf(v), 1); }
  }
  if (taugt) { sammeln(); try { ss.addEventListener('voiceschanged', sammeln); } catch { ss.onvoiceschanged = sammeln; } }
  const spruch = (k, text, tempo, hoehe, laut = 1) => { const u = new U(text), v = wer[k]; u.lang = 'de-DE'; if (v) u.voice = v; u.rate = tempo; u.pitch = hoehe; u.volume = laut; return u; };
  const silben = t => Math.max(1, (t.toLowerCase().match(/[aeiouyäöü]+/g) || []).length);
  return {
    /* Muss beim ersten Antippen laufen, sonst bleiben iPhones stumm */
    wecken() { if (geweckt || !taugt) return; geweckt = true; sammeln(); try { const u = spruch('avi', ' ', 1, 1, 0); u.onstart = u.onend = () => { gestartet = true; }; halten = [u]; ss.speak(u); setTimeout(() => { if (!gestartet && !wer.avi) taugt = false; }, 1100); } catch { taugt = false; } },
    get taugt() { return taugt; },
    /* teile: [[Text, Tempo, Tonhöhe], ...]; fertig() kommt nach dem letzten Wort. Antwort: geschätzte Dauer in Sekunden */
    sag(k, teile, fertig) {
      const dauer = teile.reduce((s, [t, tempo]) => s + silben(t) * .19 / tempo + .18, .1), id = ++lauf; let i = 0, los = false, zu = false; const schluss = () => { if (!zu && id === lauf) { zu = true; fertig(); } };
      const stumm = () => { if (id !== lauf || zu) return; let w = 0; for (const [t, tempo, hoehe] of teile) { const n = silben(t); for (let j = 0; j < n; j++) Ton.silbe(k, w + j * .19 / tempo, hoehe, j === n - 1); w += n * .19 / tempo + .18; } setTimeout(schluss, dauer * 1000); };
      if (!Ton.an) { setTimeout(schluss, dauer * 1000); return dauer; } if (!taugt) { stumm(); return dauer; }
      const weiter = () => { if (id !== lauf || zu) return; if (i >= teile.length) return schluss(); const [t, tempo, hoehe] = teile[i++], u = spruch(k, t, tempo, hoehe); halten = [...halten.slice(-6), u]; u.onstart = () => { los = gestartet = true; }; u.onend = () => { los = true; weiter(); }; u.onerror = () => { if (id !== lauf) return; if (!gestartet) taugt = false; los ? schluss() : stumm(); }; try { ss.speak(u); } catch { taugt = false; stumm(); } };
      try { if (ss.speaking || ss.pending) ss.cancel(); ss.resume(); } catch { /* egal */ }
      setTimeout(weiter, 30); setTimeout(() => { if (!los && id === lauf && !zu) { taugt = gestartet; try { ss.cancel(); } catch { /* egal */ } stumm(); } }, 1600); return dauer;
    },
    still() { lauf++; try { if (ss && (ss.speaking || ss.pending)) ss.cancel(); } catch { /* egal */ } },
  };
})();
