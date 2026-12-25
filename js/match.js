// Turns what the player typed into an accepted answer, forgiving small typos.

export function toKey(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '')
    .replace(/\bsaint\b/g, 'st')
    .replace(/ /g, '');
}

// Edit distance where swapping two neighbouring letters counts as one slip.
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

// Short words get no slack, because one letter can make a different word.
function slack(length) {
  if (length < 4) return 0;
  return length < 8 ? 1 : 2;
}

/**
 * Returns { status, answer?, typo? }
 *   accepted   an answer on the list (typo is true if spelling was corrected)
 *   ambiguous  equally close to two different answers
 *   rejected   not on the list
 */
export function findAnswer(typed, prompt, decoys = []) {
  const key = toKey(typed);
  if (!key) return { status: 'rejected' };

  const names = prompt.answers.flatMap((answer) =>
    [answer.answer, ...(answer.aliases || [])].map((name) => ({ answer, key: toKey(name) }))
  );

  const exact = names.find((n) => n.key === key);
  if (exact) return { status: 'accepted', answer: exact.answer, typo: false };

  // A correctly spelled wrong answer (Gambia) must not be "corrected" to a
  // right one (Zambia). Numbers are never typos: Henry VII is not Henry VI.
  if (decoys.some((d) => toKey(d) === key) || /\d/.test(key)) return { status: 'rejected' };

  let best = Infinity;
  let hits = new Set();
  for (const n of names) {
    const limit = slack(Math.min(key.length, n.key.length));
    if (Math.abs(key.length - n.key.length) > limit) continue;
    const distance = editDistance(key, n.key);
    if (distance > limit || distance > best) continue;
    if (distance < best) {
      best = distance;
      hits = new Set();
    }
    hits.add(n.answer);
  }
  if (hits.size === 1) return { status: 'accepted', answer: [...hits][0], typo: true };
  return { status: hits.size ? 'ambiguous' : 'rejected' };
}
