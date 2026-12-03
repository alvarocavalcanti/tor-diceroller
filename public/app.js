'use strict';

const HISTORY_KEY = 'tor-roller.history.v1';
const HISTORY_MAX = 100;
const EYE = 11;
const GANDALF = 12;
const ROLL_ANIMATION_MS = 420;
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

const EYE_SVG =
  '<svg class="die__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M2 12C6 5.5 18 5.5 22 12C18 18.5 6 18.5 2 12Z"></path>' +
  '<ellipse cx="12" cy="12" rx="2.1" ry="5.1" fill="currentColor" stroke="none"></ellipse>' +
  '</svg>';

const GANDALF_SVG =
  '<svg class="die__glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M10.5 3v18"></path>' +
  '<path d="M10.5 6.5c5.5-1 8.5 1.5 7.5 5.5-.7 2.7-3.6 4-7.5 3.5"></path>' +
  '<path d="M10.5 15.5 18 21"></path>' +
  '<circle cx="6.5" cy="6" r="1.15" fill="currentColor" stroke="none"></circle>' +
  '<circle cx="5.5" cy="11.5" r="1.15" fill="currentColor" stroke="none"></circle>' +
  '<circle cx="20" cy="17.5" r="1.15" fill="currentColor" stroke="none"></circle>' +
  '</svg>';

const TIME_FORMAT = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const state = {
  featSelected: [true, false],
  successSelected: [false, false, false, false, false, false],
  weary: false,
  miserable: false,
  mode: 'favoured',
  roll: null,
  history: [],
  rolling: false,
};

const els = {
  featDice: Array.from(document.querySelectorAll('.die--feat')),
  successDice: Array.from(document.querySelectorAll('.die--d6')),
  featCount: document.getElementById('feat-count'),
  successCount: document.getElementById('success-count'),
  weary: document.getElementById('weary'),
  miserable: document.getElementById('miserable'),
  modeFieldset: document.getElementById('mode-fieldset'),
  modeRadios: Array.from(document.querySelectorAll('input[name="mode"]')),
  rollButton: document.getElementById('roll'),
  result: document.getElementById('result'),
  historyOpen: document.getElementById('history-open'),
  historyDialog: document.getElementById('history-dialog'),
  historyClose: document.getElementById('history-close'),
  historyList: document.getElementById('history-list'),
  historyCount: document.getElementById('history-count'),
  historyClear: document.getElementById('history-clear'),
};

init();

function init() {
  state.history = loadHistory();
  bindEvents();
  syncUI();
  renderHistory();
}

function bindEvents() {
  els.featDice.forEach((button) => {
    button.addEventListener('click', () => toggleFeatDie(Number(button.dataset.index)));
  });

  els.successDice.forEach((button) => {
    button.addEventListener('click', () => toggleSuccessDie(Number(button.dataset.index)));
  });

  els.weary.addEventListener('change', onConditionChange);
  els.miserable.addEventListener('change', onConditionChange);

  els.modeRadios.forEach((radio) => {
    radio.addEventListener('change', () => {
      state.mode = radio.value;
      clearRoll();
      syncUI();
    });
  });

  els.rollButton.addEventListener('click', handleRoll);

  els.historyOpen.addEventListener('click', openHistory);
  els.historyClose.addEventListener('click', closeHistory);
  els.historyDialog.addEventListener('close', () => {
    document.body.classList.remove('is-modal-open');
  });
  els.historyDialog.addEventListener('click', onHistoryBackdropClick);
  els.historyClear.addEventListener('click', clearHistory);
}

function toggleFeatDie(index) {
  if (state.rolling) return;

  state.featSelected[index] = !state.featSelected[index];

  if (selectedCount(state.featSelected) < 2) {
    state.mode = 'favoured';
  }

  clearRoll();
  syncUI();
}

function toggleSuccessDie(index) {
  if (state.rolling) return;

  state.successSelected[index] = !state.successSelected[index];
  clearRoll();
  syncUI();
}

function onConditionChange() {
  state.weary = els.weary.checked;
  state.miserable = els.miserable.checked;
  clearRoll();
  syncUI();
}

function clearRoll() {
  state.roll = null;
}

function syncUI() {
  const featCount = selectedCount(state.featSelected);
  const successCount = selectedCount(state.successSelected);

  els.featDice.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(state.featSelected[index]));
  });

  els.successDice.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(state.successSelected[index]));
  });

  els.featCount.textContent = `${featCount} / 2`;
  els.successCount.textContent = `${successCount} / 6`;

  els.modeFieldset.hidden = featCount < 2;
  els.modeRadios.forEach((radio) => {
    radio.checked = radio.value === state.mode;
  });

  els.rollButton.disabled = featCount === 0 || state.rolling;

  const resolved = state.roll && !state.rolling ? resolveRoll(state.roll, state) : null;
  updateDiceFaces(resolved);

  if (state.rolling) return;
  if (resolved) {
    renderResult(resolved);
  } else {
    renderPlaceholder(featCount);
  }
}

function handleRoll() {
  if (state.rolling) return;
  if (selectedCount(state.featSelected) === 0) return;

  state.roll = buildRoll();
  state.rolling = true;
  setControlsDisabled(true);
  els.result.innerHTML = '<p class="result__placeholder result__placeholder--rolling">Rolling…</p>';
  syncUI();

  if (REDUCED_MOTION.matches) {
    finishRoll();
    return;
  }

  selectedDiceButtons().forEach((button) => {
    button.classList.add('is-rolling');
  });

  window.setTimeout(finishRoll, ROLL_ANIMATION_MS);
}

function finishRoll() {
  const roll = state.roll;

  state.rolling = false;
  clearRollClasses();
  setControlsDisabled(false);
  syncUI();
  addToHistory(roll);
}

function setControlsDisabled(disabled) {
  const controls = [
    ...els.featDice,
    ...els.successDice,
    els.weary,
    els.miserable,
    ...els.modeRadios,
  ];

  controls.forEach((control) => {
    control.disabled = disabled;
  });
}

function selectedDiceButtons() {
  return [
    ...els.featDice.filter((_, index) => state.featSelected[index]),
    ...els.successDice.filter((_, index) => state.successSelected[index]),
  ];
}

function clearRollClasses() {
  document.querySelectorAll('.is-rolling').forEach((element) => {
    element.classList.remove('is-rolling');
  });
}

function buildRoll() {
  return {
    feat: state.featSelected
      .map((selected, index) => (selected ? { index, face: rollFeatDie() } : null))
      .filter(Boolean),
    success: state.successSelected
      .map((selected, index) => (selected ? { index, face: rollSuccessDie() } : null))
      .filter(Boolean),
  };
}

function resolveRoll(roll, options) {
  let keptPos = 0;

  if (roll.feat.length === 2) {
    const first = featNumeric(roll.feat[0].face);
    const second = featNumeric(roll.feat[1].face);

    if (options.mode === 'ill') {
      keptPos = first <= second ? 0 : 1;
    } else {
      keptPos = first >= second ? 0 : 1;
    }
  }

  const kept = roll.feat[keptPos];
  const keptValue = featNumeric(kept.face);
  const gandalf = kept.face === GANDALF;
  const eye = kept.face === EYE;

  const success = roll.success.map((die) => {
    const negated = options.weary && die.face >= 1 && die.face <= 3;
    return {
      ...die,
      negated,
      value: negated ? 0 : die.face,
    };
  });

  const successTotal = success.reduce((sum, die) => sum + die.value, 0);
  const icons = roll.success.filter((die) => die.face === 6).length;

  return {
    feat: roll.feat,
    kept,
    keptPos,
    featValue: keptValue,
    gandalf,
    eye,
    success,
    successTotal,
    total: keptValue + successTotal,
    icons,
    negated: success.filter((die) => die.negated).length,
    automatic: gandalf ? 'success' : eye && options.miserable ? 'failure' : null,
  };
}

function updateDiceFaces(resolved) {
  els.featDice.forEach((button, index) => {
    const faceElement = button.querySelector('[data-face]');
    const die = resolved ? resolved.feat.find((item) => item.index === index) : null;

    if (!die) {
      faceElement.innerHTML = '';
      delete button.dataset.rolled;
      button.classList.remove('is-kept', 'is-discarded');
      button.setAttribute('aria-label', `Feat die ${index + 1}`);
      return;
    }

    faceElement.innerHTML = faceMarkup(die.face);
    button.dataset.rolled = 'true';

    const kept = resolved.feat.length === 1 || die.index === resolved.kept.index;
    button.classList.toggle('is-kept', kept);
    button.classList.toggle('is-discarded', !kept);
    button.setAttribute(
      'aria-label',
      `${dieLabel('Feat', index, die.face)}${kept ? '' : ', discarded'}`
    );
  });

  els.successDice.forEach((button, index) => {
    const faceElement = button.querySelector('[data-face]');
    const die = resolved ? resolved.success.find((item) => item.index === index) : null;

    if (!die) {
      faceElement.innerHTML = '';
      delete button.dataset.rolled;
      button.classList.remove('is-negated');
      button.setAttribute('aria-label', `Success die ${index + 1}`);
      return;
    }

    faceElement.innerHTML = `<span class="die__value">${die.face}</span>`;
    button.dataset.rolled = 'true';
    button.classList.toggle('is-negated', die.negated);
    button.setAttribute(
      'aria-label',
      `${dieLabel('Success', index, die.face)}${die.negated ? ', weary, counts as zero' : ''}`
    );
  });
}

function renderPlaceholder(featCount) {
  const markup = `<p class="result__placeholder">${
    featCount === 0 ? 'Select at least one Feat die.' : 'Select your dice, then roll.'
  }</p>`;

  if (els.result.innerHTML !== markup) {
    els.result.innerHTML = markup;
  }
}

function renderResult(resolved) {
  const featChips = resolved.feat
    .map((die) => {
      const kept = resolved.feat.length === 1 || die.index === resolved.kept.index;
      const className = resolved.feat.length === 2
        ? ` is-${kept ? 'kept' : 'discarded'}`
        : '';
      return `<span class="mini-die mini-die--feat${className}" role="img" aria-label="Feat: ${faceName(
        die.face
      )}${kept ? '' : ', discarded'}" title="${kept ? 'Kept' : 'Discarded'}">${faceMarkup(
        die.face
      )}</span>`;
    })
    .join('');

  const successChips = resolved.success.length
    ? resolved.success
        .map(
          (die) =>
            `<span class="mini-die mini-die--d6${
              die.negated ? ' is-zeroed' : ''
            }" role="img" aria-label="Success: ${die.face}${
              die.negated ? ', weary, zero' : ''
            }" title="${die.negated ? 'Weary: counts as 0' : 'Success die'}">${die.face}</span>`
        )
        .join('')
    : '<span class="result__none">None</span>';

  const badges = [];
  badges.push(
    `<span class="badge">${resolved.icons} success icon${
      resolved.icons === 1 ? '' : 's'
    }</span>`
  );

  if (state.weary) {
    badges.push(`<span class="badge">Weary: ${resolved.negated} negated</span>`);
  }
  if (state.miserable) {
    badges.push('<span class="badge">Miserable</span>');
  }
  if (resolved.feat.length === 2) {
    badges.push(
      `<span class="badge">${state.mode === 'ill' ? 'Ill-favoured' : 'Favoured'}</span>`
    );
  }

  let outcome;
  if (resolved.automatic === 'success') {
    outcome = { text: 'Automatic success — Gandalf Rune', className: 'success' };
  } else if (resolved.automatic === 'failure') {
    outcome = { text: 'Automatic failure — Eye of Sauron while Miserable', className: 'failure' };
  } else {
    outcome = { text: 'Compare the total to your TN', className: 'neutral' };
  }

  const featNote = resolved.kept.face === EYE ? ' (Eye counts as 0)' : '';

  els.result.innerHTML = `
    <div class="result__head">
      <div class="result__total">
        <span class="result__total-label">Total</span>
        <span class="result__total-value">${resolved.total}</span>
      </div>
      <p class="result__outcome result__outcome--${outcome.className}">${outcome.text}</p>
    </div>
    <div class="result__dice">
      <div class="result__group">
        <span class="result__group-label">Feat</span>
        <div class="result__chips">${featChips}</div>
      </div>
      <div class="result__group">
        <span class="result__group-label">Success</span>
        <div class="result__chips">${successChips}</div>
      </div>
    </div>
    <p class="result__math">Feat ${resolved.featValue}${featNote} + Successes ${
      resolved.successTotal
    } = <strong>${resolved.total}</strong></p>
    <div class="result__badges">${badges.join('')}</div>
  `;
}

function faceMarkup(face) {
  if (face === EYE) return EYE_SVG;
  if (face === GANDALF) return GANDALF_SVG;
  return `<span class="die__value">${face}</span>`;
}

function dieLabel(kind, index, face) {
  return `${kind} die ${index + 1}, ${faceName(face)}`;
}

function faceName(face) {
  if (face === EYE) return 'Eye of Sauron, zero';
  if (face === GANDALF) return 'Gandalf Rune, twelve';
  return String(face);
}

function addToHistory(roll) {
  if (!roll) return;

  const resolved = resolveRoll(roll, state);
  const entry = {
    id: makeId(),
    ts: Date.now(),
    feat: roll.feat.map((die) => ({ index: die.index, face: die.face })),
    success: roll.success.map((die) => ({ index: die.index, face: die.face })),
    keptIndex: resolved.kept.index,
    mode: state.mode,
    weary: state.weary,
    miserable: state.miserable,
    total: resolved.total,
    icons: resolved.icons,
    automatic: resolved.automatic,
  };

  state.history.unshift(entry);
  state.history = state.history.slice(0, HISTORY_MAX);
  saveHistory();
  renderHistory();
}

function renderHistory() {
  const count = state.history.length;

  els.historyCount.textContent = count === 0 ? 'No rolls yet' : `${count} roll${count === 1 ? '' : 's'}`;
  els.historyClear.disabled = count === 0;

  els.historyList.innerHTML = count === 0
    ? '<p class="history__empty">No rolls yet. Roll the dice to start a log.</p>'
    : state.history.map(historyEntryMarkup).join('');
}

function historyEntryMarkup(entry) {
  const featChips = entry.feat
    .map((die) => {
      const kept = entry.feat.length === 1 || die.index === entry.keptIndex;
      const className = entry.feat.length === 2
        ? ` is-${kept ? 'kept' : 'discarded'}`
        : '';
      return `<span class="mini-die mini-die--feat${className}" role="img" aria-label="Feat: ${faceName(
        die.face
      )}${kept ? '' : ', discarded'}">${faceMarkup(die.face)}</span>`;
    })
    .join('');

  const successChips = entry.success.length
    ? entry.success
        .map((die) => {
          const zeroed = entry.weary && die.face >= 1 && die.face <= 3;
          return `<span class="mini-die mini-die--d6${zeroed ? ' is-zeroed' : ''}" role="img" aria-label="Success: ${
            die.face
          }${zeroed ? ', weary, zero' : ''}">${die.face}</span>`;
        })
        .join('')
    : '<span class="history__none">—</span>';

  const tags = [];
  if (entry.feat.length === 2) {
    tags.push(entry.mode === 'ill' ? 'Ill-favoured' : 'Favoured');
  }
  if (entry.weary) tags.push('Weary');
  if (entry.miserable) tags.push('Miserable');
  if (entry.icons > 0) tags.push(`${entry.icons} icon${entry.icons === 1 ? '' : 's'}`);
  if (entry.automatic === 'success') tags.push('Gandalf');
  if (entry.automatic === 'failure') tags.push('Eye');

  const tagsMarkup = tags.length ? `<p class="history__tags">${tags.join(' · ')}</p>` : '';

  return `
    <article class="history__item">
      <header class="history__item-head">
        <time class="history__time" datetime="${new Date(entry.ts).toISOString()}">${TIME_FORMAT.format(entry.ts)}</time>
        <strong class="history__total">${entry.total}</strong>
      </header>
      <div class="history__dice">
        <span class="history__group" role="group" aria-label="Feat dice">${featChips}</span>
        <span class="history__plus" aria-hidden="true">+</span>
        <span class="history__group" role="group" aria-label="Success dice">${successChips}</span>
      </div>
      ${tagsMarkup}
    </article>
  `;
}

function openHistory() {
  renderHistory();

  if (typeof els.historyDialog.showModal === 'function') {
    if (!els.historyDialog.open) els.historyDialog.showModal();
  } else {
    els.historyDialog.setAttribute('open', '');
  }

  document.body.classList.add('is-modal-open');
}

function closeHistory() {
  if (typeof els.historyDialog.close === 'function' && els.historyDialog.open) {
    els.historyDialog.close();
  } else {
    els.historyDialog.removeAttribute('open');
  }

  document.body.classList.remove('is-modal-open');
}

function onHistoryBackdropClick(event) {
  if (event.target !== els.historyDialog) return;

  const rect = els.historyDialog.getBoundingClientRect();
  const inside =
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom;

  if (!inside) closeHistory();
}

function clearHistory() {
  if (state.history.length === 0) return;
  if (!window.confirm('Clear all roll history?')) return;

  state.history = [];
  saveHistory();
  renderHistory();
  els.historyClose.focus();
}

function loadHistory() {
  let raw;

  try {
    raw = localStorage.getItem(HISTORY_KEY);
  } catch {
    return [];
  }

  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidEntry).slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history.slice(0, HISTORY_MAX)));
  } catch {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history.slice(0, 25)));
    } catch {
      // Storage is unavailable; keep the in-memory history for this session.
    }
  }
}

function isValidEntry(entry) {
  if (!entry || typeof entry !== 'object') return false;
  if (typeof entry.id !== 'string' || !isValidTimestamp(entry.ts)) return false;
  if (!Array.isArray(entry.feat) || entry.feat.length < 1 || entry.feat.length > 2) return false;
  if (!Array.isArray(entry.success) || entry.success.length > 6) return false;
  if (!entry.feat.every((die) => isDie(die, 1) && die.face >= 1 && die.face <= 12)) return false;
  if (!entry.success.every((die) => isDie(die, 5) && die.face >= 1 && die.face <= 6)) {
    return false;
  }
  if (!entry.feat.some((die) => die.index === entry.keptIndex)) return false;
  if (entry.mode !== 'favoured' && entry.mode !== 'ill') return false;
  if (typeof entry.weary !== 'boolean' || typeof entry.miserable !== 'boolean') return false;
  if (!Number.isFinite(entry.total) || !Number.isFinite(entry.icons)) return false;
  if (entry.automatic !== null && entry.automatic !== 'success' && entry.automatic !== 'failure') {
    return false;
  }
  return true;
}

function isValidTimestamp(value) {
  return Number.isFinite(value) && !Number.isNaN(new Date(value).getTime());
}

function isDie(die, maxIndex) {
  return (
    Boolean(die) &&
    Number.isInteger(die.index) &&
    die.index >= 0 &&
    die.index <= maxIndex &&
    Number.isInteger(die.face)
  );
}

function selectedCount(flags) {
  return flags.reduce((count, flag) => count + (flag ? 1 : 0), 0);
}

function featNumeric(face) {
  return face === EYE ? 0 : face;
}

function rollFeatDie() {
  return 1 + randomInt(12);
}

function rollSuccessDie() {
  return 1 + randomInt(6);
}

function randomInt(maxExclusive) {
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    let value;

    do {
      globalThis.crypto.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);

    return value % maxExclusive;
  }

  return Math.floor(Math.random() * maxExclusive);
}

function makeId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
