// Search over the sections of the site. The same file runs in the browser and in the tests.

const VOWELS = "аеиоуыэюя";
const ending = (list, guarded = "") => {
  const free = list ? `(?:${list})$` : "";
  return new RegExp([guarded && `(?<=[ая])(?:${guarded})$`, free].filter(Boolean).join("|"));
};
const GERUND = ending("ившись|ывшись|ивши|ывши|ив|ыв", "вшись|вши|в");
const ADJECTIVE = ending("ими|ыми|его|ого|ему|ому|ее|ие|ые|ое|ей|ий|ый|ой|ем|им|ым|ом|их|ых|ую|юю|ая|яя|ою|ею");
const PARTICIPLE = ending("ивш|ывш|ующ", "ем|нн|вш|ющ|щ");
const VERB = ending(
  "уйте|ейте|ила|ыла|ена|ите|или|ыли|ило|ыло|ено|ует|уют|ены|ить|ыть|ишь|ей|уй|ил|ыл|им|ым|ен|ят|ит|ыт|ую|ю",
  "ете|йте|ешь|нно|ла|на|ли|ем|ло|но|ет|ют|ны|ть|й|л|н",
);
const NOUN = ending(
  "иями|ями|ами|ией|иям|ием|иях|ев|ов|ие|ье|еи|ии|ей|ой|ий|ям|ем|ам|ом|ах|ях|ию|ью|ия|ья|а|е|и|й|о|у|ы|ь|ю|я",
);

/** Cuts the endings of English words: plural, -ing, -ed and the last silent e. */
function stemEnglish(word) {
  const one = word.replace(/ie[sd]$/, "y").replace(/(ss|sh|ch|x)es$/, "$1").replace(/([^sui])s$/, "$1");
  const cut = one.replace(/(?<!e)ed$|ing$/, "");
  if (cut === one || cut.length < 3 || !/[aeiouy]/.test(cut)) return one.replace(/e$/, "");
  return cut.replace(/([^aeiouylsz])\1$/, "$1");
}

/** Snowball stemmer for Russian and a light one for English. Words in other alphabets stay as they are. */
export function stem(word) {
  if (/^[a-z]{4,}$/.test(word)) return stemEnglish(word);
  const at = [...word].findIndex((letter) => VOWELS.includes(letter));
  if (at < 0) return word;
  const head = word.slice(0, at + 1);
  let rv = word.slice(at + 1);
  const cut = (pattern) => {
    const next = rv.replace(pattern, "");
    const changed = next !== rv;
    rv = next;
    return changed;
  };
  if (!cut(GERUND)) {
    cut(/(?:ся|сь)$/);
    if (cut(ADJECTIVE)) cut(PARTICIPLE);
    else if (!cut(VERB)) cut(NOUN);
  }
  cut(/и$/);
  if (/[аеиоуыэюя][^аеиоуыэюя]+[аеиоуыэюя].*ость?$/.test(head + rv)) cut(/ость?$/);
  if (!cut(/ь$/)) {
    cut(/(?:ейше|ейш)$/);
    rv = rv.replace(/нн$/, "н");
  }
  return head + rv;
}

const LATIN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const CYRILLIC = "йцукенгшщзхъфывапролджэячсмитьбюё";
/** The same keys in the other keyboard layout: ghbvth → пример. */
export const otherLayout = (text) =>
  [...text.toLowerCase()].map((key) => CYRILLIC[LATIN.indexOf(key)] ?? LATIN[CYRILLIC.indexOf(key)] ?? key).join("");

const normal = (text) => text.toLowerCase().replaceAll("ё", "е");
export const words = (text) => normal(text).match(/[\p{L}\p{N}]+/gu) ?? [];

function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  );
}

const FIELDS = { title: 9, heading: 6, text: 1 };

/** sections: [{ url, title, heading, text }] */
export function createSearch(sections) {
  const vocabulary = new Map(); // word → its stem
  const index = new Map(); // stem → Map(section number → weight)
  sections.forEach((section, number) => {
    for (const [field, weight] of Object.entries(FIELDS)) {
      for (const word of words(section[field] ?? "")) {
        let base = vocabulary.get(word);
        if (base === undefined) vocabulary.set(word, (base = stem(word)));
        let found = index.get(base);
        if (!found) index.set(base, (found = new Map()));
        found.set(number, (found.get(number) ?? 0) + weight);
      }
    }
  });

  function match(token) {
    const result = new Map();
    const add = (base, share) => {
      const found = index.get(base);
      if (!found) return;
      const rarity = Math.log(1 + sections.length / found.size);
      for (const [number, weight] of found) {
        const score = share * rarity * (1 + Math.log(weight));
        result.set(number, Math.max(result.get(number) ?? 0, score));
      }
    };
    add(stem(token), 1);
    if (token.length > 1)
      for (const [word, base] of vocabulary) if (word !== token && word.startsWith(token)) add(base, 0.7);
    if (!result.size && token.length > 3)
      for (const [word, base] of vocabulary) if (near(word, token)) add(base, 0.4);
    return result;
  }

  function run(query, strict) {
    const all = words(query).map(match);
    const matches = all.filter((found) => found.size);
    if (!matches.length || (strict && matches.length < all.length)) return [];
    const scores = new Map();
    for (const [number] of matches[0]) {
      if (matches.every((found) => found.has(number)))
        scores.set(number, matches.reduce((sum, found) => sum + found.get(number), 0));
    }
    // No section has all the words: show sections with any of them.
    if (!scores.size)
      for (const found of matches) for (const [number, score] of found) scores.set(number, (scores.get(number) ?? 0) + score);
    const perPage = new Map();
    return [...scores]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .map(([number]) => sections[number])
      .filter(({ title }) => {
        const count = (perPage.get(title) ?? 0) + 1;
        perPage.set(title, count);
        return count <= 3;
      })
      .slice(0, 12);
  }

  return (query) => {
    // At last, a word that is nowhere in the documentation does not hide the others.
    for (const [text, strict] of [[query, true], [otherLayout(query), true], [query, false]]) {
      const found = run(text, strict);
      if (found.length) return found;
    }
    return [];
  };
}

/** Pieces of text around the first found word: [[text, isFound], …]. */
export function excerpt(text, query, length = 150) {
  const wanted = [...words(query), ...words(otherLayout(query))].map(stem);
  const hit = (word) => wanted.some((base) => base.length > 1 && (normal(word).startsWith(base) || stem(normal(word)) === base));
  const pieces = text.split(/([\p{L}\p{N}]+)/u);
  let first = pieces.findIndex((piece, i) => i % 2 && hit(piece));
  if (first < 0) first = 0;
  let start = first;
  for (let used = 0; start > 0 && used < length / 3; start--) used += pieces[start - 1].length;
  const result = start ? [["… ", false]] : [];
  for (let i = start, used = 0; i < pieces.length && used < length; i++) {
    result.push([pieces[i], i % 2 === 1 && hit(pieces[i])]);
    used += pieces[i].length;
  }
  return result;
}
