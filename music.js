// Hintergrundmusik: fröhliche Küchen-Polka, live mit WebAudio erzeugt (keine Audiodateien).
// Oom-pah-Bass, Akkorde auf 2 und 4, Löffel-am-Glas-Klirren und eine Service-Glocke am Ende jeder Strophe.
const MUSIC = (() => {
  const KEY = 'adrians-restaurant-music';
  const BEAT = 60 / 132, EIGHTH = BEAT / 2, SWING = 0.08;
  // 16 Takte à 8 Achtel. "-" = Ton halten, "." = Pause.
  const MELODY = [
    'C5 E5 G5 E5 C6 . G5 .', 'A5 . F5 A5 C6 . A5 .', 'B4 D5 G5 D5 B5 . A5 G5', 'E5 . C5 . C5 - - .',
    'G5 G5 A5 G5 E5 . C5 .', 'F5 A5 C6 A5 F5 . A5 .', 'G5 F5 E5 D5 B4 . D5 .', 'C5 E5 G5 C6 C5 . . .',
    'A4 C5 E5 A5 G5 E5 C5 .', 'F5 . A5 . F5 E5 D5 .', 'E5 G5 C6 G5 E5 . G5 .', 'D5 . G5 . B4 . D5 .',
    'C6 B5 A5 E5 A5 . E5 .', 'F5 A5 C6 . A5 . F5 .', 'G5 . B5 . D6 . B5 G5', 'C6 . G5 . C5 - . .',
  ].map(b => b.split(' '));
  const CHORDS = ['C', 'F', 'G', 'C', 'C', 'F', 'G', 'C', 'Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'C'];
  const TRIAD = { C: ['C3', 'E4', 'G4', 'C5'], F: ['F2', 'A4', 'C5', 'F5'], G: ['G2', 'B4', 'D5', 'G5'], Am: ['A2', 'A4', 'C5', 'E5'] };
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => 440 * 2 ** ((SEMI[n[0]] + 12 * (+n.slice(-1) + 1) - 69) / 12);

  let on = true, ctx = null, out = null, step = 0, next = 0, timer = 0;
  try { on = localStorage.getItem(KEY) !== '0'; } catch (e) { /* privat-Modus */ }

  function tone(f, t, dur, type, vol, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }

  function play(i, t) {
    const bar = Math.floor(i / 8) % 16, e = i % 8, mel = MELODY[bar];
    const n = mel[e];
    if (n !== '-' && n !== '.') {
      let len = 1; while (mel[e + len] === '-') len++;
      const d = len * EIGHTH * 0.9;
      tone(hz(n), t, d, 'square', 0.18, 0);
      tone(hz(n) * 2, t, d * 0.6, 'triangle', 0.08, 0); // heller Glanz obendrauf
    }
    const [root, ...chord] = TRIAD[CHORDS[bar]];
    if (e === 0) { tone(hz(root), t, BEAT * 0.8, 'triangle', 0.5, 0); tone(120, t, 0.15, 'sine', 0.5, 45); } // Oom + Bumm
    if (e === 4) tone(hz(root) * 1.5, t, BEAT * 0.8, 'triangle', 0.45, 0);                              // Pah (Quinte)
    if (e === 2 || e === 6) chord.forEach(c => tone(hz(c), t, 0.12, 'square', 0.05, 0));            // Nachschlag
    if (e % 2 === 1 && (e === 7 || bar % 2)) tone(3520, t, 0.05, 'sine', 0.06, 0);                    // Löffel am Glas
    if (e === 5 && bar % 8 === 7) { tone(2093, t, 1.4, 'sine', 0.25, 0); tone(5020, t, 0.8, 'sine', 0.08, 0); } // Ding! Bestellung fertig
  }

  function schedule() {
    while (next < ctx.currentTime + 1) {
      play(step, next + (step % 2 ? SWING * EIGHTH * 2 : 0));
      next += EIGHTH; step = (step + 1) % 128;
    }
  }

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.18; out.connect(ctx.destination);
      next = ctx.currentTime + 0.1;
    }
    ctx.resume();
    if (!timer) { schedule(); timer = setInterval(schedule, 400); } // eine Sekunde Vorrat, selten aufwachen
  }
  const stop = () => { clearInterval(timer); timer = 0; if (ctx) ctx.suspend(); };

  // Browser erlauben Ton erst nach einer Berührung/einem Klick.
  document.addEventListener('pointerdown', () => { if (on) start(); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (on) document.hidden ? stop() : start(); });

  return {
    get on() { return on; },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) { /* egal */ }
      on ? start() : stop();
    },
  };
})();
