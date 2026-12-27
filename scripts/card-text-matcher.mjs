// Shared card-text detector. `check-no-card-data.mjs` scans source files with it and
// `check-disputes.mjs` runs every record sentence through it.
// Plain Node, no dependencies.

/** Strings that mean card data, a data file or a vendor site is being referenced. */
export const FORBIDDEN = ['text.en.json', 'data/cards', 'janime', 'marvelherorush'];

// Printed ability markers: the full-width brackets that wrap a zone (`【FIELD】`) and the
// uppercase ability kind written before them. Card names use 「」, so they never match.
const ZONE_BRACKET = /【[^】]*】/;
const ABILITY_KIND = /\b(?:ACTI|TRIG|AUTO|COUNTER·ACTI|COUNTER)\s*[【(\[]/;
const ONCE_PER_TURN = /\bONCE PER TURN\b/;
const QUOTED_LIMIT = 60;

/** True when a double-quoted span of 60+ characters exists (curly, or paired straight quotes per line). */
export function hasLongQuote(text) {
  if (/“[^”\n]{60,}”/.test(text)) return true;
  for (const line of text.split('\n')) {
    const parts = line.split('"');
    if (parts.length % 2 === 0) continue;
    for (let i = 1; i < parts.length; i += 2) if (parts[i].length >= QUOTED_LIMIT) return true;
  }
  return false;
}

/**
 * The reasons a sentence looks like card text rather than a paraphrase. An empty list means clean.
 * @param {string} text
 * @returns {string[]}
 */
export function cardTextHits(text) {
  const hits = [];
  const lower = text.toLowerCase();
  for (const needle of FORBIDDEN) if (lower.includes(needle)) hits.push(`contains "${needle}"`);
  if (ZONE_BRACKET.test(text)) hits.push('contains a printed zone bracket');
  if (ABILITY_KIND.test(text)) hits.push('contains a printed ability marker');
  if (ONCE_PER_TURN.test(text)) hits.push('contains a printed once-per-turn marker');
  if (hasLongQuote(text)) hits.push('contains a quoted span of 60+ characters');
  return hits;
}
