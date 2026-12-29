import type { Wrapped } from "./types";

// Words everyone uses: true, but boring as "word of the year". Also applied when showing Wrappeds saved before a word
// was added here, so improving this list never means paying X to read someone's posts again.
export const FILLER = new Set(
  (
    "people person guys everyone someone anyone good great best better nice bad btw actually literally basically honestly love like hate few lot lots little bit " +
    "back first last next again always already maybe almost around because before after while since without through right true same other others another " +
    "work works working use used using does doing done come came goes went take took give look looking feel feels say said says tell try start started find help keep " +
    "man bro sir big real sure haha hey hello yep yup nope okay yes also well far days weeks months years hours minutes tomorrow yesterday tonight morning"
  ).split(" "),
);

/** The word of the year, and the topic they wouldn't shut up about, without the boring ones. */
export function bestWords(data: Pick<Wrapped, "topWords" | "topic">) {
  const good = data.topWords.filter((w) => !FILLER.has(w.word));
  const word = good[0] ?? data.topWords[0] ?? null;
  const dull = !data.topic || data.topic.name.split(" ").some((w) => FILLER.has(w)) || data.topic.name === word?.word;
  const second = good.find((w) => w.word !== word?.word);
  return { word, topic: dull ? (second ? { name: second.word, count: second.count } : null) : data.topic };
}
