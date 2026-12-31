import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOCALES } from "@cpsdesk/contracts";
import ar from "./ar";
import de from "./de";
import en from "./en";
import es from "./es";
import fr from "./fr";
import it_ from "./it";

type Tree = { [key: string]: string | Tree };

const MERGED: Record<string, Tree> = { ar, de, en, es, fr, it: it_ };
const TRANSLATIONS = LOCALES.filter((locale) => locale !== "en");
const PLURAL = /_(zero|one|two|few|many|other)$/;

/** Every string with its full key, plural suffixes kept. */
function entriesOf(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : entriesOf(value, `${prefix + key}.`),
  );
}

/** Keys with plural suffixes folded, since languages have different plural forms. */
const keysOf = (tree: Tree) => entriesOf(tree).map(([key]) => key.replace(PLURAL, ""));
function pluralStems(tree: Tree) {
  const keys = entriesOf(tree).map(([key]) => key);
  const stems = keys.filter((key) => PLURAL.test(key)).map((key) => key.replace(PLURAL, ""));
  return [...new Set(stems)].sort();
}

const sortedKeys = (tree: Tree) => [...new Set(keysOf(tree))].sort();
const filesIn = (lang: string) =>
  readdirSync(join(__dirname, lang)).filter((file) => file.endsWith(".json"));
const read = (lang: string, file: string): Tree =>
  JSON.parse(readFileSync(join(__dirname, lang, file), "utf8"));

/** The {{values}} and <tags> a string relies on; count is optional, as a singular may spell it out. */
const tokensOf = (text: string) =>
  [...text.matchAll(/\{\{\s*([\w.]+)[^}]*\}\}|<\/?([a-z0-9]+)\s*\/?>/gi)]
    .map((match) => (match[1] ? `{{${match[1]}}}` : `<${match[2]}>`))
    .filter((token) => token !== "{{count}}");

/** The tokens of each folded key, across its plural forms. */
function tokensByKey(tree: Tree): Map<string, string[]> {
  const byKey = new Map<string, Set<string>>();
  for (const [key, text] of entriesOf(tree)) {
    const folded = key.replace(PLURAL, "");
    const tokens = byKey.get(folded) ?? new Set<string>();
    tokensOf(text).forEach((token) => tokens.add(token));
    byKey.set(folded, tokens);
  }
  return new Map([...byKey].map(([key, tokens]) => [key, [...tokens].sort()]));
}

/** Help shown inside a one-line field, which can't wrap on a phone. */
const FIELD_HELP = [
  "announcements.compose.pickDate",
  "clientProfile.edit.websiteHint",
  "clientProfile.edit.whatsappHint",
  "clientProfile.people.jobTitleHint",
  "clients.invite.emailHint",
  "contracts.form.more.own.titleHint",
  "contracts.form.send.messageHint",
  "files.audience.clientsNote",
  "inquiries.answer.optional",
  "inquiries.builder.closesOnHint",
  "inquiries.builder.referenceHint",
  "inquiries.builder.slugHint",
  "projects.form.membersHint",
  "reports.form.reviewersHint",
  "settings.company.hints.legalName",
  "settings.company.hints.nameAr",
  "settings.company.hints.supportEmail",
  "settings.company.hints.supportWhatsapp",
  "settings.slides.subtitleHint",
  "settings.staff.form.emailHint",
  ...Object.keys(en.contracts.hints).map((field) => `contracts.hints.${field}`),
];
const FIELD_HELP_MAX_LENGTH = 40;

describe("locale files", () => {
  it.each(LOCALES)("keep the help inside fields short enough for a phone in %s", (lang) => {
    const texts = new Map(entriesOf(MERGED[lang]!));
    const lengths = FIELD_HELP.map((key) => [key, texts.get(key)?.length ?? Infinity] as const);
    expect(lengths.filter(([, length]) => length > FIELD_HELP_MAX_LENGTH)).toEqual([]);
  });

  it.each(TRANSLATIONS)("come in the same files in %s as in English", (lang) => {
    expect(filesIn(lang)).toEqual(filesIn("en"));
  });

  it.each(TRANSLATIONS)("define the same keys in %s as in English, file by file", (lang) => {
    for (const file of filesIn("en")) {
      expect(sortedKeys(read(lang, file)), file).toEqual(sortedKeys(read("en", file)));
    }
    expect(sortedKeys(MERGED[lang]!)).toEqual(sortedKeys(en));
  });

  it.each(TRANSLATIONS)("keep every placeholder and tag of the English text in %s", (lang) => {
    const english = tokensByKey(en);
    for (const [key, tokens] of tokensByKey(MERGED[lang]!)) {
      expect(tokens, key).toEqual(english.get(key));
    }
  });

  it.each(LOCALES)("give every counted string all the plural forms %s needs", (lang) => {
    const needed = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    const keys = new Set(entriesOf(MERGED[lang]!).map(([key]) => key));
    // Folding keys alone would allow a single translation to replace a whole plural family.
    const counted = pluralStems(MERGED[lang]!);
    expect(counted).toEqual(pluralStems(en));
    for (const stem of counted) {
      expect(
        needed.filter((form) => !keys.has(`${stem}_${form}`)),
        stem,
      ).toEqual([]);
    }
  });

  it("never define a key in two files", () => {
    const total = filesIn("en").reduce((sum, file) => sum + keysOf(read("en", file)).length, 0);
    expect(keysOf(en)).toHaveLength(total);
  });

  it.each(LOCALES)("have no empty strings in %s", (lang) => {
    const empties = entriesOf(MERGED[lang]!).filter(([, text]) => !text.trim());
    expect(empties.map(([key]) => key)).toEqual([]);
  });
});
