/**
 * Shared bilingual medication suggestion list with common brand-name aliases
 * (US & Canada) for instant client-side autocomplete across StackChecker,
 * HomeSearchClient, GardenClient, and NpnCheckerClient.
 */
export interface MedicationSuggestionEntry {
  canonicalEn: string;
  canonicalFr: string;
  aliases: string[];
}

export const MEDICATION_SUGGESTIONS: readonly MedicationSuggestionEntry[] = [
  {
    canonicalEn: "Warfarin",
    canonicalFr: "Warfarine",
    aliases: ["Coumadin", "Jantoven"],
  },
  { canonicalEn: "Apixaban", canonicalFr: "Apixaban", aliases: ["Eliquis"] },
  {
    canonicalEn: "Rivaroxaban",
    canonicalFr: "Rivaroxaban",
    aliases: ["Xarelto"],
  },
  {
    canonicalEn: "Dabigatran",
    canonicalFr: "Dabigatran",
    aliases: ["Pradaxa"],
  },
  {
    canonicalEn: "Clopidogrel",
    canonicalFr: "Clopidogrel",
    aliases: ["Plavix"],
  },
  {
    canonicalEn: "Aspirin",
    canonicalFr: "Aspirine",
    aliases: ["ASA", "Acide acétylsalicylique"],
  },
  {
    canonicalEn: "Levothyroxine",
    canonicalFr: "Lévothyroxine",
    aliases: ["Synthroid", "Eltroxin"],
  },
  {
    canonicalEn: "Atorvastatin",
    canonicalFr: "Atorvastatine",
    aliases: ["Lipitor"],
  },
  {
    canonicalEn: "Rosuvastatin",
    canonicalFr: "Rosuvastatine",
    aliases: ["Crestor"],
  },
  {
    canonicalEn: "Metformin",
    canonicalFr: "Metformine",
    aliases: ["Glucophage"],
  },
  { canonicalEn: "Sertraline", canonicalFr: "Sertraline", aliases: ["Zoloft"] },
  {
    canonicalEn: "Escitalopram",
    canonicalFr: "Escitalopram",
    aliases: ["Cipralex", "Lexapro"],
  },
  { canonicalEn: "Fluoxetine", canonicalFr: "Fluoxétine", aliases: ["Prozac"] },
  { canonicalEn: "Citalopram", canonicalFr: "Citalopram", aliases: ["Celexa"] },
  {
    canonicalEn: "Venlafaxine",
    canonicalFr: "Venlafaxine",
    aliases: ["Effexor"],
  },
  {
    canonicalEn: "Duloxetine",
    canonicalFr: "Duloxétine",
    aliases: ["Cymbalta"],
  },
  {
    canonicalEn: "Ibuprofen",
    canonicalFr: "Ibuprofène",
    aliases: ["Advil", "Motrin"],
  },
  {
    canonicalEn: "Acetaminophen",
    canonicalFr: "Acétaminophène",
    aliases: ["Tylenol", "Paracétamol"],
  },
  { canonicalEn: "Digoxin", canonicalFr: "Digoxine", aliases: ["Lanoxin"] },
  {
    canonicalEn: "Cyclosporine",
    canonicalFr: "Cyclosporine",
    aliases: ["Neoral", "Sandimmune"],
  },
  {
    canonicalEn: "Tacrolimus",
    canonicalFr: "Tacrolimus",
    aliases: ["Prograf"],
  },
  { canonicalEn: "Lithium", canonicalFr: "Lithium", aliases: ["Carbolith"] },
  {
    canonicalEn: "Semaglutide",
    canonicalFr: "Sémaglutide",
    aliases: ["Ozempic", "Wegovy", "Rybelsus"],
  },
  {
    canonicalEn: "Omeprazole",
    canonicalFr: "Oméprazole",
    aliases: ["Prilosec", "Losec"],
  },
  {
    canonicalEn: "Amlodipine",
    canonicalFr: "Amlodipine",
    aliases: ["Norvasc"],
  },
  {
    canonicalEn: "Lisinopril",
    canonicalFr: "Lisinopril",
    aliases: ["Zestril", "Prinivil"],
  },
  {
    canonicalEn: "Metoprolol",
    canonicalFr: "Métoprolol",
    aliases: ["Lopressor", "Betaloc"],
  },
  {
    canonicalEn: "Prednisone",
    canonicalFr: "Prednisone",
    aliases: ["Deltasone"],
  },
  { canonicalEn: "Alprazolam", canonicalFr: "Alprazolam", aliases: ["Xanax"] },
  { canonicalEn: "Lorazepam", canonicalFr: "Lorazépam", aliases: ["Ativan"] },
  {
    canonicalEn: "Zolpidem",
    canonicalFr: "Zolpidem",
    aliases: ["Ambien", "Sublinox"],
  },
  {
    canonicalEn: "Amiodarone",
    canonicalFr: "Amiodarone",
    aliases: ["Cordarone"],
  },
  {
    canonicalEn: "Carbamazepine",
    canonicalFr: "Carbamazépine",
    aliases: ["Tegretol"],
  },
  {
    canonicalEn: "Phenytoin",
    canonicalFr: "Phénytoïne",
    aliases: ["Dilantin"],
  },
  {
    canonicalEn: "Methotrexate",
    canonicalFr: "Méthotrexate",
    aliases: ["Trexall"],
  },
  {
    canonicalEn: "Tamoxifen",
    canonicalFr: "Tamoxifène",
    aliases: ["Nolvadex"],
  },
];

export interface MedicationSuggestionMatch {
  label: string;
  canonicalEn: string;
  matchedAlias: string | null;
}

/**
 * Filter common medications by generic EN/FR name or brand-name alias
 * (accent-insensitive). Returns localized labels alongside any matched brand alias.
 */
export function matchMedicationSuggestions(
  query: string,
  fr: boolean,
  options?: { exclude?: ReadonlyArray<string>; limit?: number }
): MedicationSuggestionMatch[] {
  const norm = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();

  const q = norm(query);
  if (q.length < 2) return [];

  const excluded = new Set((options?.exclude ?? []).map(norm));
  const limit = options?.limit ?? 6;
  const matches: MedicationSuggestionMatch[] = [];

  for (const entry of MEDICATION_SUGGESTIONS) {
    const label = fr ? entry.canonicalFr : entry.canonicalEn;
    if (excluded.has(norm(label)) || excluded.has(norm(entry.canonicalEn))) {
      continue;
    }
    const enMatch = norm(entry.canonicalEn).includes(q);
    const frMatch = norm(entry.canonicalFr).includes(q);
    const aliasMatch = entry.aliases.find((a) => norm(a).includes(q)) ?? null;
    if (enMatch || frMatch || aliasMatch) {
      matches.push({
        label,
        canonicalEn: entry.canonicalEn,
        matchedAlias:
          !enMatch && !frMatch ? aliasMatch : (entry.aliases[0] ?? null),
      });
      if (matches.length >= limit) break;
    }
  }

  return matches;
}
