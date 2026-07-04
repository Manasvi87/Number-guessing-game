(() => {
  'use strict';

  const MIN = 1;
  const MAX = 100;
  const MAX_ATTEMPTS = 7;
  const GOLDEN_ANGLE = 137.50776405003785; // spaces guess-dots evenly without overlap
  const RADAR_CENTER = 100;
  const RADAR_MAX_RADIUS = 90;

  const state = {
    target: null,
    attempts: 0,
    gameOver: false,
    bestScore: null,
  };

  const els = {
    form: document.getElementById('guessForm'),
    input: document.getElementById('guessInput'),
    button: null, // set after form lookup
    feedback: document.getElementById('feedback'),
    meterFill: document.getElementById('meterFill'),
    meterWord: document.getElementById('meterWord'),
    attemptCount: document.getElementById('attemptCount'),
    bestScore: document.getElementById('bestScore'),
    newGameBtn: document.getElementById('newGameBtn'),
    dotsLayer: document.getElementById('dotsLayer'),
    console: document.querySelector('.console'),
  };
  els.button = els.form.querySelector('.guess-btn');

  function randomTarget() {
    return Math.floor(Math.random() * (MAX - MIN + 1)) + MIN;
  }

  function maxPossibleDistance(target) {
    return Math.max(target - MIN, MAX - target);
  }

  function normalizedDistance(guess, target) {
    const dist = Math.abs(guess - target);
    const maxDist = maxPossibleDistance(target);
    return maxDist === 0 ? 0 : dist / maxDist;
  }

  function bandForDistance(n) {
    if (n <= 0.05) return { word: 'extremely close', tier: 'hot' };
    if (n <= 0.15) return { word: 'very close', tier: 'hot' };
    if (n <= 0.35) return { word: 'close', tier: 'warm' };
    if (n <= 0.6) return { word: 'far', tier: 'cold' };
    return { word: 'very far', tier: 'cold' };
  }

  function dotPosition(index, normalized) {
    const angleDeg = (index * GOLDEN_ANGLE) % 360;
    const angleRad = (angleDeg * Math.PI) / 180;
    const r = normalized * RADAR_MAX_RADIUS;
    return {
      x: RADAR_CENTER + r * Math.cos(angleRad),
      y: RADAR_CENTER + r * Math.sin(angleRad),
    };
  }

  function addDot(x, y, cssClass) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', x.toFixed(2));
    circle.setAttribute('cy', y.toFixed(2));
    circle.setAttribute('r', cssClass === 'dot-locked' ? '4.5' : '3.4');
    circle.setAttribute('class', `dot ${cssClass}`);
    els.dotsLayer.appendChild(circle);
  }

  function setFeedback(text, cssClass) {
    els.feedback.textContent = text;
    els.feedback.className = 'feedback' + (cssClass ? ` ${cssClass}` : '');
  }

  function updateMeter(normalized, tier) {
    const pct = Math.max(4, (1 - normalized) * 100);
    els.meterFill.style.width = `${pct}%`;
    els.meterFill.classList.remove('band-hot', 'band-warm', 'band-cold');
    els.meterFill.classList.add(`band-${tier}`);
  }

  function endRound({ locked }) {
    state.gameOver = true;
    els.input.disabled = true;
    els.button.disabled = true;
    els.console.classList.toggle('is-locked', locked);
    els.console.classList.toggle('is-lost', !locked);
  }

  function handleGuess(rawValue) {
    if (state.gameOver) return;

    const value = Number(rawValue);
    if (!Number.isInteger(value) || value < MIN || value > MAX) {
      setFeedback(`Enter a whole number between ${MIN} and ${MAX}.`, 'is-error');
      return;
    }

    state.attempts += 1;
    els.attemptCount.textContent = state.attempts;

    if (value === state.target) {
      const isNewBest = state.bestScore === null || state.attempts < state.bestScore;
      if (isNewBest) state.bestScore = state.attempts;
      els.bestScore.textContent = state.bestScore;

      addDot(RADAR_CENTER, RADAR_CENTER, 'dot-locked');
      setFeedback(
        `Locked on! Found it in ${state.attempts} ${state.attempts === 1 ? 'guess' : 'guesses'}.` +
          (isNewBest ? ' New best.' : ''),
        'is-win'
      );
      updateMeter(0, 'hot');
      endRound({ locked: true });
      return;
    }

    const normalized = normalizedDistance(value, state.target);
    const band = bandForDistance(normalized);
    const { x, y } = dotPosition(state.attempts - 1, normalized);
    addDot(x, y, value > state.target ? 'dot-high' : 'dot-low');
    updateMeter(normalized, band.tier);
    els.meterWord.textContent = band.word;

    const direction = value > state.target
      ? 'Too high — try a lower number. ▼'
      : 'Too low — try a higher number. ▲';

    if (state.attempts >= MAX_ATTEMPTS) {
      setFeedback(`Out of guesses — it was ${state.target}.`, 'is-lose');
      endRound({ locked: false });
      return;
    }

    setFeedback(direction, value > state.target ? 'is-high' : 'is-low');
  }

  function newGame() {
    state.target = randomTarget();
    state.attempts = 0;
    state.gameOver = false;

    els.attemptCount.textContent = '0';
    els.bestScore.textContent = state.bestScore === null ? '—' : state.bestScore;
    els.dotsLayer.innerHTML = '';
    els.meterFill.style.width = '0%';
    els.meterFill.classList.remove('band-hot', 'band-warm', 'band-cold');
    els.meterWord.textContent = '—';
    els.console.classList.remove('is-locked', 'is-lost');
    els.input.disabled = false;
    els.button.disabled = false;
    els.input.value = '';
    setFeedback('enter a number to begin', '');
    els.input.focus();
  }

  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    handleGuess(els.input.value);
    els.input.value = '';
    if (!state.gameOver) els.input.focus();
  });

  els.newGameBtn.addEventListener('click', newGame);

  newGame();
})();