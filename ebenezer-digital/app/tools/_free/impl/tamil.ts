/** Phonetic English → Tamil transliteration (Azhagi/Google-style common scheme). */
const VOWELS: [string, string, string][] = [
  // [latin, independent, sign]
  ["aa", "ஆ", "ா"], ["A", "ஆ", "ா"], ["ai", "ஐ", "ை"], ["au", "ஔ", "ௌ"],
  ["ii", "ஈ", "ீ"], ["I", "ஈ", "ீ"], ["ee", "ஈ", "ீ"], ["uu", "ஊ", "ூ"], ["U", "ஊ", "ூ"], ["oo", "ஓ", "ோ"], ["O", "ஓ", "ோ"],
  ["E", "ஏ", "ே"], ["a", "அ", ""], ["i", "இ", "ி"], ["u", "உ", "ு"], ["e", "எ", "ெ"], ["o", "ஒ", "ொ"],
];
const CONS: [string, string][] = [
  ["ksh", "க்ஷ"], ["sri", "ஸ்ரீ"], ["zh", "ழ"], ["ng", "ங"], ["nj", "ஞ"], ["ch", "ச"], ["sh", "ஷ"], ["th", "த"], ["dh", "த"], ["tr", "ற்ற"],
  ["k", "க"], ["g", "க"], ["c", "ச"], ["s", "ச"], ["S", "ஸ"], ["j", "ஜ"], ["t", "ட"], ["T", "ட"], ["d", "ட"], ["D", "ட"], ["N", "ண"],
  ["n", "ன"], ["w", "ந"], ["p", "ப"], ["b", "ப"], ["f", "ஃப"], ["m", "ம"], ["y", "ய"], ["r", "ர"], ["R", "ற"], ["l", "ல"],
  ["L", "ள"], ["v", "வ"], ["h", "ஹ"], ["x", "க்ஸ"], ["q", "க"], ["z", "ஸ"],
];
const PULLI = "்";

function matchAt<T extends [string, ...string[]]>(list: T[], s: string, i: number): T | null {
  for (const e of list) if (s.startsWith(e[0], i)) return e;
  return null;
}

export function toTamil(s: string): string {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (!/[A-Za-z]/.test(ch)) { out += ch; i++; continue; }
    const wordStart = i === 0 || !/[A-Za-z]/.test(s[i - 1]);
    const cons = matchAt(CONS, s, i);
    if (cons) {
      let ta = cons[1];
      let len = cons[0].length;
      if (cons[0] === "n" && s.startsWith("th", i + 1)) { ta = "ந்த"; len = 3; }
      else if (cons[0] === "n" && s.startsWith("dh", i + 1)) { ta = "ந்த"; len = 3; }
      else if (cons[0] === "n" && s[i + 1] === "d") { ta = "ண்ட"; len = 2; }
      else if (cons[0] === "ng" && /[aeiouAEIOU]/.test(s[i + 2] || "")) { ta = "ங்க"; }
      else if (cons[0] === "n" && wordStart) ta = "ந";
      i += len;
      const v = matchAt(VOWELS, s, i);
      if (v) { out += ta + v[2]; i += v[0].length; }
      else out += ta + PULLI;
      continue;
    }
    const v = matchAt(VOWELS, s, i);
    if (v) { out += v[1]; i += v[0].length; continue; }
    out += ch; i++;
  }
  return out;
}
