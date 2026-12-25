import { findAnswer, toKey } from './match.js';
import { Scene, MAX_SCORE, placeFor, kmFor, formatKm } from './scene.js';

const PROMPTS_PER_ROUND = 5;
const SECONDS = 30;

const panel = document.querySelector('#panel');
const announcer = document.querySelector('#announcer');
const scene = new Scene(document.querySelector('#sky'));

let data;
let round;
let ticker = 0;

// ---------- small helpers ----------

// Builds an element. Text always goes in as text, never as HTML.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name === 'class') node.className = value;
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

function show(screen, ...children) {
  document.body.dataset.screen = screen;
  panel.replaceChildren(...children.filter(Boolean));
  panel.scrollTop = 0;
}

function announce(text) {
  announcer.textContent = '';
  setTimeout(() => (announcer.textContent = text), 30);
}

// Storage can be blocked in private windows; the game works without it.
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(`aphelion-${key}`)) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(`aphelion-${key}`, JSON.stringify(value));
  } catch { /* nothing to do */ }
}

function rarityName(rarity) {
  if (rarity <= 20) return 'Everyone’s first thought';
  if (rarity <= 45) return 'A well-worn route';
  if (rarity <= 70) return 'Off the usual route';
  if (rarity <= 89) return 'Rarely charted';
  return 'Uncharted';
}

const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;

// Prefers prompts that haven't come up lately.
function choosePrompts() {
  const ids = data.prompts.map((p) => p.id);
  let seen = load('seen', []).filter((id) => ids.includes(id));
  if (ids.length - seen.length < PROMPTS_PER_ROUND) seen = seen.slice(-PROMPTS_PER_ROUND);
  const deck = data.prompts.filter((p) => !seen.includes(p.id));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const chosen = deck.slice(0, PROMPTS_PER_ROUND);
  save('seen', [...seen, ...chosen.map((p) => p.id)]);
  return chosen;
}

// ---------- screens ----------

function showStart() {
  const best = load('best', 0);
  scene.moveTo({ ship: 0, zoom: 0, marks: [] });
  const start = el('button', { class: 'primary', type: 'button', onclick: startRound }, 'Launch');
  show('start',
    el('h1', { class: 'title' }, 'Aphelion'),
    el('p', { class: 'lead' }, 'Name something that fits the prompt. The less obvious it is, the farther you fly.'),
    el('ul', { class: 'rules' },
      el('li', {}, el('b', {}, '5 prompts'), ' take you out from Earth.'),
      el('li', {}, el('b', {}, '30 seconds'), ' for each one. Keep trying until something is accepted.'),
      el('li', {}, el('b', {}, '1 to 100 points'), ' an answer. Your first accepted answer counts.')),
    start,
    best > 0 && el('p', { class: 'quiet' }, `Your farthest flight: ${placeFor(best).reached.name}, ${points(best)}`));
  start.focus({ preventScroll: true });
}

function startRound() {
  round = { prompts: choosePrompts(), log: [], score: 0 };
  scene.moveTo({ ship: 0, zoom: 0, marks: [] });
  showPrompt();
}

function showPrompt() {
  const index = round.log.length;
  const prompt = round.prompts[index];
  const tried = new Set();
  const deadline = performance.now() + SECONDS * 1000;

  const pips = Array.from({ length: SECONDS }, () => el('i'));
  const count = el('span', { class: 'count' }, String(SECONDS));
  const input = el('input', {
    id: 'answer', type: 'text', autocomplete: 'off', autocapitalize: 'off',
    autocorrect: 'off', spellcheck: 'false', maxlength: '60', enterkeyhint: 'go',
  });
  const message = el('p', { class: 'message', role: 'status' });

  const finish = (result) => {
    clearInterval(ticker);
    round.log.push({ prompt, ...result });
    if (result.answer) round.score += result.answer.rarity;
    showReveal();
  };

  const attempt = () => {
    const typed = input.value.trim();
    if (!typed) return false;
    const result = findAnswer(typed, prompt, data.decoys[prompt.decoys]);
    if (result.status === 'accepted') {
      finish({ answer: result.answer, typed, typo: result.typo });
      return true;
    }
    const key = toKey(typed);
    if (result.status === 'ambiguous') message.textContent = `“${typed}” is close to two answers. Check the spelling.`;
    else if (tried.has(key)) message.textContent = `You already tried “${typed}”.`;
    else message.textContent = `“${typed}” isn’t on the list. Try another.`;
    tried.add(key);
    input.select();
    return false;
  };

  show('play',
    el('div', { class: 'status' },
      el('span', {}, `Prompt ${index + 1} of ${PROMPTS_PER_ROUND}`),
      el('span', {}, points(round.score))),
    el('h2', { class: 'prompt', id: 'prompt' }, prompt.prompt),
    el('p', { class: 'hint', id: 'hint' }, prompt.hint),
    el('div', { class: 'timer' }, el('div', { class: 'pips', 'aria-hidden': 'true' }, pips), count, el('span', { class: 'sr' }, 'seconds left')),
    el('form', { onsubmit: (event) => { event.preventDefault(); attempt(); } },
      el('label', { for: 'answer' }, 'Your answer'),
      el('div', { class: 'entry' }, input, el('button', { class: 'primary', type: 'submit' }, 'Send'))),
    message,
    el('button', { class: 'plain', type: 'button', onclick: () => finish({}) }, 'Skip this prompt'));
  input.setAttribute('aria-describedby', 'prompt hint');
  input.focus({ preventScroll: true });
  announce(`${prompt.prompt} ${prompt.hint}`);

  let shown = SECONDS;
  clearInterval(ticker);
  ticker = setInterval(() => {
    const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    if (left === shown) return;
    shown = left;
    count.textContent = String(left);
    pips.forEach((pip, i) => pip.classList.toggle('spent', i >= left));
    panel.classList.toggle('hurry', left <= 10);
    if (left === 10) announce('10 seconds left');
    // When time runs out, whatever is in the box still gets a chance.
    if (left === 0 && !attempt()) finish({ timedOut: true });
  }, 100);
}

function showReveal() {
  panel.classList.remove('hurry');
  const entry = round.log[round.log.length - 1];
  const { prompt, answer } = entry;
  const last = round.log.length === PROMPTS_PER_ROUND;
  scene.moveTo({ ship: round.score, marks: marksSoFar() });

  const sorted = [...prompt.answers].sort((a, b) => a.rarity - b.rarity);
  const next = el('button', { class: 'primary', type: 'button', onclick: last ? showResults : showPrompt },
    last ? 'See your flight' : 'Next prompt');

  let note = 'No points this time.';
  if (answer) note = entry.typo ? `${rarityName(answer.rarity)}. We read “${entry.typed}” as ${answer.answer}.` : `${rarityName(answer.rarity)}.`;

  show('reveal',
    el('div', { class: 'status' },
      el('span', {}, `Prompt ${round.log.length} of ${PROMPTS_PER_ROUND}`),
      el('span', {}, points(round.score))),
    el('p', { class: 'asked' }, prompt.prompt),
    el('h2', { class: 'verdict' }, answer ? answer.answer : entry.timedOut ? 'Out of time' : 'Skipped'),
    answer && el('p', { class: 'gain' }, `+${answer.rarity}`),
    el('p', { class: 'note' }, note),
    el('div', { class: 'compare' },
      column('Most obvious', sorted.slice(0, 3), answer),
      column('Least obvious', sorted.slice(-3).reverse(), answer)),
    next);
  next.focus({ preventScroll: true });
  announce(answer ? `${answer.answer}, ${points(answer.rarity)}. ${note}` : `${entry.timedOut ? 'Out of time' : 'Skipped'}. ${note}`);
}

function column(title, answers, chosen) {
  return el('div', {},
    el('h3', {}, title),
    el('ol', {}, answers.map((a) =>
      el('li', { class: a === chosen ? 'yours' : null }, el('span', {}, a.answer), el('b', {}, String(a.rarity))))));
}

function marksSoFar() {
  let total = 0;
  return round.log.filter((e) => e.answer).map((e) => (total += e.answer.rarity));
}

function showResults() {
  const { score, log } = round;
  const best = load('best', 0);
  const { reached, next } = placeFor(score);
  if (score > best) save('best', score);
  scene.moveTo({ ship: score, zoom: 1, marks: marksSoFar() });

  const headline = reached.score === 0
    ? (score === 0 ? 'You never left the pad' : 'You didn’t quite reach orbit')
    : `You reached ${reached.name.replace(/^The /, 'the ').replace('Low', 'low')}`;
  const onward = next ? `${points(next.score - score)} short of ${next.name.replace(/^The /, 'the ').replace('Low', 'low')}.` : 'as far as the chart goes.';

  const again = el('button', { class: 'primary', type: 'button', onclick: startRound }, 'Fly again');
  show('results',
    el('h2', { class: 'verdict' }, headline),
    el('p', { class: 'total' }, el('b', {}, String(score)), ` of ${MAX_SCORE} points`),
    el('p', { class: 'note' }, `${score > 0 ? `About ${formatKm(kmFor(score))} from Earth, ` : ''}${onward}`),
    score > best && el('p', { class: 'record' }, 'That’s your farthest flight yet.'),
    again,
    el('h3', {}, 'Flight log'),
    el('ol', { class: 'log' }, log.map((entry) => {
      const rarest = entry.prompt.answers.reduce((a, b) => (b.rarity > a.rarity ? b : a));
      return el('li', {},
        el('div', {},
          el('small', {}, entry.prompt.prompt),
          el('strong', {}, entry.answer ? entry.answer.answer : entry.timedOut ? 'Out of time' : 'Skipped'),
          entry.answer !== rarest && el('small', {}, `Least obvious: ${rarest.answer}`)),
        el('b', {}, String(entry.answer ? entry.answer.rarity : 0)));
    })));
  again.focus({ preventScroll: true });
  announce(`${headline}. ${score} of ${MAX_SCORE} points.`);
}

// ---------- start up ----------

try {
  const response = await fetch('data/answers.json');
  if (!response.ok) throw new Error(`answers.json returned ${response.status}`);
  data = await response.json();
  showStart();
} catch (error) {
  console.error(error);
  show('start',
    el('h1', { class: 'title' }, 'Aphelion'),
    el('p', { class: 'lead' }, 'The prompts didn’t load. Check your connection, then reload the page.'),
    el('button', { class: 'primary', type: 'button', onclick: () => location.reload() }, 'Reload'));
}
