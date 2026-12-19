import type { Guide } from "./types";
import {
  EMA_HERBAL,
  FDA_SUPPLEMENTS,
  HC_LNHPD,
  HC_NHP,
  NCCIH_GLANCE,
  NCCIH_SJW,
  NCCIH_WISE,
  PUBMED,
} from "./shared-sources";

export const SAFETY_GUIDES: Guide[] = [
  {
    slug: "how-to-check-an-interaction",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title: "How to check a herb–drug interaction safely",
      metaTitle: "How to Check a Herb–Drug Interaction",
      metaDescription:
        "A practical walkthrough of checking a herb against your medication: what the result means, what it does not mean, and what to do with it.",
      intro:
        "A checker gives you a starting point, not an answer. This guide walks through how to use one without over-trusting it, and what to bring to a pharmacist so the conversation is worth having.",
      sections: [
        {
          heading: "Start with the exact product, not the plant",
          paragraphs: [
            "Two products made from the same plant are not interchangeable. A dried leaf in a tea, a concentrated extract in a capsule and a tincture can differ by an order of magnitude in how much of a given compound you actually take, and the interaction risk follows the amount.",
            "Write down what the label says — the plant, the part used, the form, and the amount per serving — not what the bottle is marketed as. If the label does not state the strength, that is already useful information: it is a product you cannot reason about.",
          ],
        },
        {
          heading: "Check the pair, then check around the pair",
          paragraphs: [
            "When you check one herb against one medicine, you learn about that pair. You do not learn about the other four things you take. Run each herb separately against each medicine, and pay attention to repeated mechanisms: two different herbs that both thin the blood are not two independent mild risks.",
            "A result of “no recorded interaction” means the pair is not in the curated table. It does not mean the combination has been studied and cleared.",
          ],
        },
        {
          heading: "Read the severity, then read the source",
          paragraphs: [
            "Severity labels are only as good as the evidence behind them. Open the citation for the pair you care about. If it is a single case report, treat the finding as a signal worth asking about, not as a measured risk. If it is a pharmacokinetic study with numbers, that is a different kind of claim.",
            "This site records the source for each pair for exactly this reason: the label is a summary, and the source is the evidence.",
          ],
        },
        {
          heading: "Take the question to a pharmacist",
          paragraphs: [
            "A pharmacist can see your actual prescriptions, doses and history, and can check interactions against the products you really bought. That is the step that turns a database result into a decision.",
            "Bring the list — plant, form, amount, timing — and say what you are trying to achieve. “Is this safe with my warfarin, and does the timing matter?” is a question a pharmacist can answer; “is turmeric safe?” is not.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NCCIH_WISE, FDA_SUPPLEMENTS],
    },
    fr: {
      title:
        "Comment vérifier une interaction plante-médicament sans se tromper",
      metaTitle: "Vérifier une interaction plante-médicament",
      metaDescription:
        "Comment vérifier une plante contre vos médicaments : ce que le résultat veut dire, ce qu’il ne veut pas dire, et quoi faire ensuite.",
      intro:
        "Un vérificateur donne un point de départ, pas une réponse. Ce guide explique comment s’en servir sans lui faire trop confiance, et quoi apporter à un pharmacien pour que la conversation serve à quelque chose.",
      sections: [
        {
          heading: "Partez du produit exact, pas de la plante",
          paragraphs: [
            "Deux produits tirés de la même plante ne sont pas interchangeables. Une feuille séchée en infusion, un extrait concentré en gélule et une teinture peuvent varier d’un ordre de grandeur sur la quantité de composé réellement absorbée — et le risque d’interaction suit la quantité.",
            "Notez ce que dit l’étiquette : la plante, la partie utilisée, la forme et la quantité par portion — pas le nom commercial. Si l’étiquette n’indique pas la concentration, c’est déjà une information utile : c’est un produit sur lequel on ne peut pas raisonner.",
          ],
        },
        {
          heading: "Vérifiez la paire, puis ce qu’il y a autour",
          paragraphs: [
            "Vérifier une plante contre un médicament renseigne sur cette paire. Pas sur les quatre autres produits que vous prenez. Faites chaque plante séparément contre chaque médicament, et surveillez les mécanismes qui se répètent : deux plantes différentes qui fluidifient le sang ne sont pas deux risques légers indépendants.",
            "Un résultat « aucune interaction répertoriée » signifie que la paire n’est pas dans la table. Pas que l’association a été étudiée et jugée sans danger.",
          ],
        },
        {
          heading: "Lisez la gravité, puis lisez la source",
          paragraphs: [
            "Une étiquette de gravité vaut ce que valent les preuves derrière. Ouvrez la citation de la paire qui vous concerne. S’il s’agit d’un seul cas rapporté, prenez-le comme un signal à vérifier, pas comme un risque mesuré. S’il s’agit d’une étude pharmacocinétique avec des chiffres, ce n’est pas la même affirmation.",
            "Ce site conserve la source de chaque paire précisément pour cela : l’étiquette est un résumé, la source est la preuve.",
          ],
        },
        {
          heading: "Posez la question à un pharmacien",
          paragraphs: [
            "Un pharmacien voit vos ordonnances, vos doses et votre dossier, et peut vérifier les interactions contre les produits que vous avez réellement achetés. C’est l’étape qui transforme un résultat de base de données en décision.",
            "Apportez la liste — plante, forme, quantité, heure — et dites ce que vous cherchez à obtenir. « Est-ce compatible avec ma warfarine, et l’heure de prise change-t-elle quelque chose ? » est une question à laquelle un pharmacien peut répondre ; « le curcuma est-il sûr ? » ne l’est pas.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NCCIH_WISE, FDA_SUPPLEMENTS],
    },
    related: [
      {
        href: "/herb-drug-interactions",
        en: "Interaction library",
        fr: "Bibliothèque d’interactions",
      },
      { href: "/methodology", en: "Methodology", fr: "Méthodologie" },
      {
        href: "/herbs",
        en: "Herb database",
        fr: "Base de données des plantes",
      },
    ],
  },
  {
    slug: "how-to-read-herb-evidence",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title: "How to read herb evidence: traditional use vs clinical evidence",
      metaTitle: "Reading Herb Evidence: Traditional Use vs Clinical Evidence",
      metaDescription:
        "What the evidence grades on HerbAlly mean, how a single case report differs from a trial, and why “not studied” is not the same as “safe”.",
      intro:
        "The same sentence — “this herb helps with sleep” — can rest on a 2,000-person trial or on a book from 1930. Evidence grades exist to tell those apart before you decide how much weight to give the claim.",
      sections: [
        {
          heading: "Four grades, and what each one is worth",
          paragraphs: [
            "Primary source: the claim traces to a specific study or an official monograph, and the citation is on the page. This is the strongest thing the site records — and still only as good as the study.",
            "Clinical evidence: human trials exist, but they are limited, small, or disagree with each other. Real evidence, mixed signal.",
            "Traditional use: the use is documented historically and has not been tested clinically. That is not zero — long use sometimes reflects something real — but it is not a measured effect either.",
            "Unknown — not enough data: the honest answer when nobody has looked. It appears on this site rather than being filled with a plausible sentence.",
          ],
        },
        {
          heading: "A case report is not a trial",
          paragraphs: [
            "Much of what is published about herb–drug interactions is a single case report: one patient, one outcome, often with confounders nobody controlled. Case reports are how rare harms get noticed at all, so they matter — but they cannot tell you how likely something is.",
            "When a page cites one case, read it as “this has happened”, not as “this will happen to you” or “this happens to 1 in 100”.",
          ],
        },
        {
          heading: "“Not studied” is not “safe”",
          paragraphs: [
            "An absent warning is the most misread signal on any health site. Most herb–drug combinations have never been studied in anyone. The absence of a recorded interaction reflects the state of the literature, not the safety of the combination.",
            "That is why this site distinguishes an unrecorded pair from a studied, benign one — and why the interaction checker says “not recorded” rather than “no interaction”.",
          ],
        },
        {
          heading: "How to use a grade when you are the reader",
          paragraphs: [
            "Match your decision to the strength of the evidence. A traditional-use claim about a tea is a reasonable thing to read about; it is not a reasonable basis for changing a prescription. For anything that interacts with a medicine you take, the grade that matters is the one on the interaction, and the source behind it.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, EMA_HERBAL, PUBMED],
    },
    fr: {
      title:
        "Comment lire les preuves sur les plantes : usage traditionnel et preuves cliniques",
      metaTitle: "Lire les preuves : usage traditionnel ou preuves cliniques",
      metaDescription:
        "Ce que signifient les niveaux de preuve sur HerbAlly, la différence entre un cas rapporté et un essai, et pourquoi « non étudié » n’est pas « sans danger ».",
      intro:
        "La même phrase — « cette plante aide à dormir » — peut reposer sur un essai de 2 000 personnes ou sur un livre de 1930. Les niveaux de preuve servent à faire la différence avant de décider quel poids donner à l’affirmation.",
      sections: [
        {
          heading: "Quatre niveaux, et ce que chacun vaut",
          paragraphs: [
            "Source primaire : l’énoncé renvoie à une étude précise ou à une monographie officielle, et la citation figure sur la page. C’est le niveau le plus fort enregistré par le site — et il vaut encore ce que vaut l’étude.",
            "Preuves cliniques : des essais chez l’humain existent, mais ils sont limités, petits ou se contredisent. De vraies données, un signal mitigé.",
            "Usage traditionnel : l’usage est documenté historiquement et n’a pas été testé cliniquement. Ce n’est pas zéro — un usage long reflète parfois quelque chose de réel — mais ce n’est pas un effet mesuré non plus.",
            "Inconnu — données insuffisantes : la réponse honnête quand personne n’a regardé. Elle apparaît sur ce site au lieu d’être remplacée par une phrase plausible.",
          ],
        },
        {
          heading: "Un cas rapporté n’est pas un essai",
          paragraphs: [
            "Une bonne partie de ce qui est publié sur les interactions plante-médicament tient à un seul cas : un patient, un résultat, souvent avec des facteurs que personne n’a contrôlés. Les cas rapportés sont la façon dont les effets rares se font remarquer, donc ils comptent — mais ils ne disent pas quelle est la probabilité.",
            "Quand une page cite un cas unique, lisez « cela est arrivé », pas « cela vous arrivera » ni « une personne sur 100 ».",
          ],
        },
        {
          heading: "« Non étudié » n’est pas « sans danger »",
          paragraphs: [
            "L’absence d’avertissement est le signal le plus mal lu sur un site de santé. La plupart des combinaisons plante-médicament n’ont jamais été étudiées chez quiconque. L’absence d’interaction répertoriée reflète l’état de la littérature, pas l’innocuité de l’association.",
            "C’est pourquoi ce site distingue une paire non répertoriée d’une paire étudiée et bénigne — et pourquoi le vérificateur écrit « non répertorié » plutôt que « aucune interaction ».",
          ],
        },
        {
          heading: "Utiliser un niveau de preuve quand on est le lecteur",
          paragraphs: [
            "Alignez votre décision sur la force des preuves. Une affirmation d’usage traditionnel à propos d’une infusion est raisonnable à lire ; ce n’est pas une base raisonnable pour changer une ordonnance. Pour tout ce qui interagit avec un médicament que vous prenez, le niveau qui compte est celui de l’interaction, et la source derrière.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, EMA_HERBAL, PUBMED],
    },
    related: [
      { href: "/methodology", en: "Methodology", fr: "Méthodologie" },
      {
        href: "/herbs",
        en: "Herb database",
        fr: "Base de données des plantes",
      },
      { href: "/faq", en: "Common questions", fr: "Questions fréquentes" },
    ],
  },
  {
    slug: "how-the-dosage-calculator-works",
    status: "published",
    updated: "2026-11-26",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-26",
    en: {
      title:
        "How the adult herbal reference dose lookup works — and its limits",
      metaTitle: "How the Adult Herbal Reference Dose Lookup Works",
      metaDescription:
        "How HerbAlly displays unscaled adult monograph doses (18+ only), why it never scales by weight or age, and why standardized extracts differ.",
      intro:
        "HerbAlly's dosage tool looks up published adult monograph reference amounts and confirms adult eligibility (18+). It does not calculate personalized doses, scale by body weight or surface area, or support pediatric use.",
      sections: [
        {
          heading: "What it actually checks and displays",
          paragraphs: [
            "First, the tool verifies that the user is an adult (age 18–120). Age is used solely as a mandatory 18+ safety gate — changing 25 to 65 does not change the displayed amount.",
            "It then displays the unscaled adult reference dose recorded in HerbAlly's monograph or regulatory record alongside the named dosage forms (e.g., dried root, standardized extract, capsule, or tea). It does not adjust for kidney or liver function, pregnancy, breastfeeding, body composition, or prescription drugs.",
          ],
        },
        {
          heading:
            "Reference dose is not a recommendation — and extracts differ",
          paragraphs: [
            "A monograph range describes what has been studied or traditionally used in adults — not a personal target. Commercial extracts vary widely in concentration, solvent (aqueous tea vs hydroalcoholic tincture), and standardized marker compounds (for example, % curcuminoids or % hypericin).",
            "A milligram amount for raw herb powder is not 1:1 interchangeable with a concentrated 10:1 extract. Always compare your product label against the monograph's preparation form.",
          ],
        },
        {
          heading: "Children, pregnancy and breastfeeding",
          paragraphs: [
            "HerbAlly blocks pediatric dosing entirely. Weight-based formulas (Clark's, Young's, BSA) are disabled because scaling an adult botanical dose for an infant, child, or adolescent is clinically unsafe without pediatric supervision.",
            "Pregnancy and breastfeeding also require individual clinician guidance; when safety data are absent, the honest answer is that data are lacking.",
          ],
        },
        {
          heading: "What to do with the reference range",
          paragraphs: [
            "Bring the monograph range and your exact bottle label (including NPN, extract ratio, and non-medicinal ingredients) to a pharmacist or physician so they can verify suitability alongside your health conditions and medications.",
          ],
        },
      ],
      sources: [NCCIH_WISE, EMA_HERBAL],
    },
    fr: {
      title:
        "Comment fonctionne l'outil de dose adulte de référence — et ses limites",
      metaTitle: "Comment fonctionne l'outil de dose adulte de référence",
      metaDescription:
        "Comment HerbAlly affiche les repères adultes non ajustés (18+ uniquement), sans calcul par poids ou âge, et pourquoi les extraits diffèrent.",
      intro:
        "L'outil de posologie HerbAlly affiche les repères posologiques adultes publiés dans les monographies et vérifie l'âge adulte (18+). Il ne calcule pas de dose personnalisée, n'ajuste ni selon le poids ni selon l'âge, et exclut toute posologie pédiatrique.",
      sections: [
        {
          heading: "Ce qu'il vérifie et affiche réellement",
          paragraphs: [
            "L'outil confirme d'abord que l'utilisateur est adulte (18 à 120 ans). L'âge sert uniquement de contrôle de sécurité 18+ — saisir 25 ou 65 ans ne modifie pas la valeur affichée.",
            "Il affiche ensuite la dose adulte de référence non ajustée issue des monographies HerbAlly ou des registres réglementaires, avec les formes galéniques connues (poudre, extrait standardisé, tisane, capsule). Il ne tient compte ni des fonctions rénale ou hépatique, ni de la grossesse, de l'allaitement ou des médicaments.",
          ],
        },
        {
          heading: "Une dose de référence n'est pas une recommandation",
          paragraphs: [
            "Une fourchette monographique décrit un repère étudié ou traditionnel chez l'adulte — jamais une cible individuelle. Les préparations commerciales diffèrent fortement selon le solvant (infusion aqueuse vs teinture), le ratio d'extrait (p. ex. 10:1) et la teneur en composés actifs standardisés.",
            "Une quantité en milligrammes de plante brute n'est jamais équivalente à un extrait concentré. Vérifiez toujours la forme et la standardisation inscrites sur votre flacon.",
          ],
        },
        {
          heading: "Enfants, grossesse et allaitement",
          paragraphs: [
            "HerbAlly bloque totalement la posologie pédiatrique. Les formules basées sur le poids ou la surface corporelle (Clark, Young) sont désactivées : extrapoler une dose adulte à un enfant est cliniquement dangereux sans avis pédiatrique spécialisé.",
            "De même, la grossesse et l'allaitement exigent un avis médical personnalisé ; lorsque les données manquent, la réponse honnête est de l'indiquer clairement.",
          ],
        },
        {
          heading: "Comment utiliser ce repère en pratique",
          paragraphs: [
            "Apportez la fourchette monographique et l'étiquette exacte de votre produit (NPN, ratio d'extrait et ingrédients non médicinaux) à votre pharmacien ou médecin afin qu'il évalue l'adéquation avec vos traitements.",
          ],
        },
      ],
      sources: [NCCIH_WISE, EMA_HERBAL],
    },
    related: [
      {
        href: "/calculator",
        en: "Adult Dose Reference",
        fr: "Référence posologique adulte",
      },
      { href: "/methodology", en: "Methodology", fr: "Méthodologie" },
      {
        href: "/herbs",
        en: "Herb database",
        fr: "Base de données des plantes",
      },
    ],
  },
  {
    slug: "herbs-and-blood-thinners",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title: "Herbs and blood thinners: why the interactions matter",
      metaTitle: "Herbs and Blood Thinners: Why Interactions Matter",
      metaDescription:
        "An educational overview of how herbs can interfere with anticoagulants and antiplatelet medicines, and why the risk is not always visible.",
      intro:
        "Blood thinners have a narrow margin between “protects you” and “bleeds you”. Anything that nudges clotting, platelet function or how the drug is metabolised can move you across that line without any obvious symptom at first.",
      sections: [
        {
          heading: "Three ways a herb can interfere",
          paragraphs: [
            "Pharmacodynamic: the herb does something similar to the drug. Herbs that affect platelet function or clotting, taken alongside an anticoagulant, can add to the effect rather than balance it.",
            "Pharmacokinetic: the herb changes how much drug is in your blood, by altering the enzymes that break it down or the transporters that move it. The patient feels nothing; the blood level changes.",
            "Displacement and absorption: some herbs and supplements bind or slow absorption, changing how much of a dose actually arrives.",
          ],
        },
        {
          heading: "Why “I feel fine” is not the test",
          paragraphs: [
            "Anticoagulation is measured in the blood, not in how you feel. A meaningful shift in clotting tendency can be present with no symptoms until the day it is not — a bruise that will not settle, a nosebleed that keeps going, blood in stool or urine.",
            "That is the argument for checking before you combine, rather than after something happens.",
          ],
        },
        {
          heading: "What this site can and cannot tell you",
          paragraphs: [
            "HerbAlly records curated pairs with a severity and a source. That is enough to know a combination is worth asking about, and to know which pairs the literature actually describes. It is not a measurement of your clotting status, and the absence of a pair is not clearance.",
            "If you take an anticoagulant or an antiplatelet medicine, the useful move is to list every herb and supplement you use — including teas and “natural” products — and have them checked against your prescriptions.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, FDA_SUPPLEMENTS, PUBMED],
    },
    fr: {
      title: "Plantes et anticoagulants : pourquoi les interactions comptent",
      metaTitle: "Plantes et anticoagulants : risques d'interaction",
      metaDescription:
        "Comment certaines plantes interfèrent avec les anticoagulants et antiplaquettaires, et pourquoi le risque hémorragique reste parfois discret.",
      intro:
        "Les anticoagulants ont une marge étroite entre « vous protège » et « vous fait saigner ». Tout ce qui touche la coagulation, la fonction plaquettaire ou le métabolisme du médicament peut vous faire franchir cette ligne sans symptôme évident au début.",
      sections: [
        {
          heading: "Trois façons d’interférer",
          paragraphs: [
            "Pharmacodynamique : la plante fait quelque chose de semblable au médicament. Les plantes qui agissent sur les plaquettes ou la coagulation, prises avec un anticoagulant, peuvent s’additionner à l’effet plutôt que l’équilibrer.",
            "Pharmacocinétique : la plante modifie la quantité de médicament dans le sang, en altérant les enzymes qui le décomposent ou les transporteurs qui le déplacent. La personne ne ressent rien ; le taux sanguin change.",
            "Déplacement et absorption : certaines plantes et certains suppléments se lient au médicament ou ralentissent son absorption, ce qui change la quantité réellement disponible.",
          ],
        },
        {
          heading: "Pourquoi « je me sens bien » ne suffit pas",
          paragraphs: [
            "La coagulation se mesure dans le sang, pas dans le ressenti. Un changement notable de la tendance à coaguler peut être présent sans symptôme jusqu’au jour où il ne l’est plus — un bleu qui ne se résorbe pas, un saignement de nez qui continue, du sang dans les selles ou les urines.",
            "C’est l’argument pour vérifier avant de combiner, plutôt qu’après coup.",
          ],
        },
        {
          heading: "Ce que ce site peut dire, et ce qu’il ne peut pas",
          paragraphs: [
            "HerbAlly consigne des paires répertoriées avec une gravité et une source. C’est assez pour savoir qu’une association mérite une question, et pour savoir quelles paires la littérature décrit vraiment. Ce n’est pas une mesure de votre coagulation, et l’absence d’une paire n’est pas une autorisation.",
            "Si vous prenez un anticoagulant ou un antiplaquettaire (warfarine, apixaban/Eliquis, rivaroxaban/Xarelto, clopidogrel/Plavix), listez chaque produit avec son numéro NPN de Santé Canada et demandez à votre pharmacien communautaire ou clinique d’anticoagulothérapie (et au dossier RAMQ au Québec) de le vérifier contre vos ordonnances. En cas de saignement aigu ou d’ingestion suspecte, joignez Info-Santé 811 ou le CAPQ (1-800-463-5060).",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, FDA_SUPPLEMENTS, PUBMED],
    },
    related: [
      {
        href: "/herb-drug-interactions",
        en: "Interaction library",
        fr: "Bibliothèque d’interactions",
      },
      {
        href: "/herbs/turmeric",
        en: "Turmeric profile",
        fr: "Fiche du curcuma",
      },
      { href: "/methodology", en: "Methodology", fr: "Méthodologie" },
    ],
  },
  {
    slug: "herbs-for-sleep-and-anxiety",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title: "Herbs for sleep and anxiety: what the evidence says",
      metaTitle: "Herbs for Sleep and Anxiety: What the Evidence Says",
      metaDescription:
        "What is actually established about common calming herbs, where the evidence is thin, and why sedation plus other medicines is the risk to watch.",
      intro:
        "Sleep and anxiety are the two reasons people most often reach for a herb — and the two areas where the gap between “traditionally used” and “shown to work” is widest. Here is how to read that gap honestly.",
      sections: [
        {
          heading: "The evidence is uneven, not absent",
          paragraphs: [
            "Some calming herbs have small randomised trials behind them; many have only traditional use. Small trials in this area are frequently short, industry-funded, and inconsistent between studies, which is why the same herb can look promising in one review and unimpressive in the next.",
            "On this site that difference shows up as an evidence grade per herb, and as a citation list you can open. A herb graded “traditional use” is not a herb we are calling ineffective — it is one where nobody has produced the trial.",
          ],
        },
        {
          heading: "The interaction that actually matters",
          paragraphs: [
            "Sedation adds up. Calming herbs taken with alcohol, benzodiazepines, sleeping tablets, opioids or antihistamines can produce more sedation than either would alone — and that is a driving and falls risk, not a theoretical one.",
            "A second pattern worth knowing: some calming herbs affect the same liver enzymes that clear other medicines, which changes drug levels without changing how you feel.",
          ],
        },
        {
          heading: "What this guide is not",
          paragraphs: [
            "It is not a recommendation to take anything, and it does not name a dose. Persistent insomnia and anxiety are treatable conditions, and the treatments with the strongest evidence are not herbs. If sleep has been poor for weeks, that is a conversation with a clinician, not a supplement decision.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NCCIH_WISE, PUBMED],
    },
    fr: {
      title: "Plantes pour le sommeil et l’anxiété : ce que disent les preuves",
      metaTitle: "Plantes pour le sommeil et l’anxiété : les preuves",
      metaDescription:
        "Ce qui est réellement établi sur les plantes calmantes courantes, où les preuves sont minces, et pourquoi la sédation cumulée est le risque à surveiller.",
      intro:
        "Le sommeil et l’anxiété sont les deux raisons pour lesquelles on se tourne le plus souvent vers une plante — et les deux domaines où l’écart entre « traditionnellement utilisé » et « démontré » est le plus large. Voici comment lire cet écart honnêtement.",
      sections: [
        {
          heading: "Les preuves sont inégales, pas absentes",
          paragraphs: [
            "Certaines plantes calmantes ont derrière elles de petits essais randomisés ; beaucoup n’ont qu’un usage traditionnel. Les petits essais dans ce domaine sont souvent courts, financés par l’industrie et incohérents d’une étude à l’autre, ce qui explique qu’une même plante paraisse prometteuse dans une revue et décevante dans la suivante.",
            "Sur ce site, cette différence apparaît sous forme d’un niveau de preuve par plante et d’une liste de citations que vous pouvez ouvrir. Une plante classée « usage traditionnel » n’est pas une plante déclarée inefficace — c’est une plante pour laquelle personne n’a produit l’essai.",
          ],
        },
        {
          heading: "L’interaction qui compte vraiment",
          paragraphs: [
            "La sédation s’additionne. Des plantes calmantes prises avec de l’alcool, des benzodiazépines, des somnifères, des opioïdes ou des antihistaminiques peuvent produire plus de sédation que chacun séparément — et c’est un risque de chute et de conduite, pas une théorie.",
            "Un second mécanisme à connaître : certaines plantes calmantes agissent sur les mêmes enzymes du foie qui éliminent d’autres médicaments, ce qui change les taux sanguins sans changer le ressenti.",
          ],
        },
        {
          heading: "Ce que ce guide n’est pas",
          paragraphs: [
            "Ce n’est pas une recommandation de prendre quoi que ce soit, et il ne nomme aucune dose. L’insomnie et l’anxiété persistantes sont des conditions traitables, et les traitements les mieux étayés ne sont pas des plantes. Si le sommeil est mauvais depuis des semaines, c’est une conversation avec un clinicien, pas une décision de supplément.",
          ],
        },
      ],
      sources: [NCCIH_GLANCE, NCCIH_WISE, PUBMED],
    },
    related: [
      {
        href: "/symptoms/anxiety",
        en: "Herbs by symptom: anxiety",
        fr: "Plantes par symptôme : anxiété",
      },
      {
        href: "/herbs/valerian",
        en: "Valerian profile",
        fr: "Fiche de la valériane",
      },
      {
        href: "/herb-drug-interactions",
        en: "Interaction library",
        fr: "Bibliothèque d’interactions",
      },
    ],
  },
  {
    slug: "herbs-to-stop-before-surgery",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title: "Which herbs to stop before surgery — and when to tell your team",
      metaTitle: "Herbs to Stop Before Surgery: 2-Week Pre-Op Checklist",
      metaDescription:
        "Why surgical teams ask you to stop certain herbal supplements two weeks before surgery: bleeding risk, anesthesia, blood pressure, and CYP450 effects.",
      intro:
        "Herbal products are pharmacologically active even when sold as teas, powders, or natural health capsules. Around surgery and dental procedures, four mechanisms matter most: prolonged bleeding, deeper or unpredictable anesthesia, blood pressure swings under anaesthetic, and changes in how post-operative pain medicines are cleared.",
      sections: [
        {
          heading: "The standard two-week rule",
          paragraphs: [
            "Surgical and anaesthesia pre-admission clinics commonly advise stopping concentrated herbal supplements at least two weeks before scheduled surgery. Two weeks covers roughly five elimination half-lives for longer-acting plant constituents, allows platelet function to recover where antiplatelet effects occurred, and gives liver enzymes such as CYP3A4 time to reset after enzyme inducers.",
            "Do not wait until the morning of the procedure to mention a supplement, and never restart products right after discharge without clearing them against new post-operative anticoagulants, antibiotics, or pain medications.",
          ],
        },
        {
          heading: "Herbs linked to peri-operative bleeding",
          paragraphs: [
            "Garlic, ginkgo biloba, ginseng, ginger, turmeric extracts, willow bark, dong quai, and high-dose vitamin E or fish-oil combinations can affect platelet aggregation or add to anticoagulants and NSAIDs. Even when everyday dietary amounts are benign, concentrated capsules before an incision or spinal block are a different exposure.",
            "Tell your surgeon and anesthesiologist about every root or extract capsule you take, especially before neurosurgery, ophthalmic surgery, epidurals, or dental extractions.",
          ],
        },
        {
          heading: "Sedation, blood pressure, and blood sugar effects",
          paragraphs: [
            "Sedating herbs such as valerian and kava can potentiate central nervous system depression from general anaesthetics, benzodiazepines, or opioid analgesics. Abruptly stopping long-term high-dose valerian right before surgery has also been flagged in anaesthesia literature as a potential withdrawal concern, which is another reason to discuss timing early at your pre-op visit.",
            "Glycemic-lowering herbs (bitter melon, fenugreek, ginseng) can complicate fasting before surgery, while licorice root can promote sodium retention, potassium loss, and elevated blood pressure.",
          ],
        },
        {
          heading: "Why St. John's wort disrupts post-op medicines",
          paragraphs: [
            "St. John's wort (Hypericum perforatum) strongly induces CYP3A4, CYP2C9, and P-glycoprotein. That speeds clearance of several post-operative and hospital medications — including anticoagulants, steroids, immunosuppressants, calcium-channel blockers, and certain anaesthetics — while combining it with serotonergic analgesics such as tramadol or meperidine increases serotonin-syndrome risk.",
          ],
        },
        {
          heading: "What to bring to pre-admission",
          paragraphs: [
            "Bring the actual bottles or snap photos of every front label (with the 8-digit NPN in Canada) and Supplement Facts or Medicinal Ingredients panel. Run your full list alongside your prescription medications first, print the interaction sheet, and hand it directly to your pre-op nurse or pharmacist.",
          ],
        },
      ],
      sources: [NCCIH_WISE, NCCIH_SJW, FDA_SUPPLEMENTS, HC_NHP],
    },
    fr: {
      title:
        "Quelles plantes arrêter avant une chirurgie — et quand prévenir l’équipe",
      metaTitle: "Plantes avant une chirurgie : aide-mémoire pré-op",
      metaDescription:
        "Pourquoi arrêter certains suppléments de plantes deux semaines avant une chirurgie : risques de saignement, anesthésie, tension et enzymes hépatiques.",
      intro:
        "Les produits de plantes contiennent des composés actifs, même sous forme d’infusion concentrée, de poudre ou de gélules naturelles. Autour d’une chirurgie ou d’une intervention dentaire, quatre risques dominent : saignement prolongé, anesthésie imprévisible, variations de pression artérielle et élimination modifiée des médicaments postopératoires.",
      sections: [
        {
          heading: "La règle habituelle des deux semaines",
          paragraphs: [
            "Les cliniques de préadmission recommandent généralement d’interrompre les suppléments de plantes concentrés au moins 14 jours avant une chirurgie planifiée. Ce délai laisse aux plaquettes le temps de se renouveler et aux enzymes hépatiques comme le CYP3A4 de revenir vers leur niveau basal après un inducteur.",
            "N’attendez jamais le matin de l’opération pour mentionner un produit naturel, et ne le reprenez pas après votre sortie sans vérifier sa compatibilité avec vos anticoagulants, antibiotiques ou analgésiques postopératoires.",
          ],
        },
        {
          heading: "Plantes associées au risque de saignement",
          paragraphs: [
            "L’ail, le ginkgo biloba, le ginseng, le gingembre, les extraits de curcuma, l’écorce de saule et l’angélique chinoise (dong quai) peuvent freiner l’agrégation plaquettaire ou s’additionner aux anticoagulants et aux AINS. Un extrait concentré en gélule avant une incision ou une péridurale n’a rien à voir avec une épice culinaire.",
            "Signalez chaque extrait à votre chirurgien et à votre anesthésiste, surtout avant une intervention rachidienne, oculaire, neurochirurgicale ou une extraction dentaire.",
          ],
        },
        {
          heading: "Sédation, tension artérielle et glycémie",
          paragraphs: [
            "Des plantes calmantes comme la valériane et le kava peuvent amplifier la dépression du système nerveux central causée par les anesthésiques, les benzodiazépines ou les opioïdes. À l’inverse, un arrêt brutal après un usage prolongé de valériane mérite d’être planifié avec l’équipe lors de la consultation préopératoire.",
            "Les plantes hypoglycémiantes compliquent le jeûne préopératoire, tandis que la racine de réglisse peut provoquer rétention hydrosodée, perte de potassium et hausse de la pression artérielle.",
          ],
        },
        {
          heading: "Pourquoi le millepertuis perturbe les suites opératoires",
          paragraphs: [
            "Le millepertuis (Hypericum perforatum) induit fortement le CYP3A4, le CYP2C9 et la glycoprotéine P. Il accélère l’élimination de nombreux médicaments hospitaliers — anticoagulants, corticoïdes, immunosuppresseurs, bloqueurs calciques — et majore le risque sérotoninergique avec certains antalgiques comme le tramadol.",
          ],
        },
        {
          heading: "Quoi apporter à la clinique de préadmission",
          paragraphs: [
            "Apportez les flacons originaux ou une photo claire de chaque étiquette (incluant le numéro NPN à 8 chiffres de Santé Canada au Québec et au Canada) et de la liste d’ingrédients médicinaux. Vérifiez l’ensemble de votre trousse contre vos ordonnances (y compris vos médicaments couverts au dossier RAMQ), imprimez le bilan et remettez-le au pharmacien d’officine ou à l’infirmière de préadmission ; pour toute question urgente hors heures ouvrables au Québec, Info-Santé 811 et le CAPQ (1-800-463-5060) restent accessibles 24/7.",
          ],
        },
      ],
      sources: [NCCIH_WISE, NCCIH_SJW, FDA_SUPPLEMENTS, HC_NHP],
    },
    related: [
      {
        href: "/herb-drug-interactions",
        en: "My Stack Checker & Printable Sheet",
        fr: "Vérificateur complet & feuille imprimable",
      },
      {
        href: "/npn-checker",
        en: "Health Canada NPN Decoder",
        fr: "Décodeur NPN Santé Canada",
      },
      { href: "/herbs/garlic", en: "Garlic profile", fr: "Fiche de l’ail" },
    ],
  },
  {
    slug: "how-to-read-health-canada-npn",
    status: "published",
    updated: "2026-11-18",
    reviewedBy: "yasser-bheekun",
    reviewedOn: "2026-11-18",
    en: {
      title:
        "How to read a Health Canada NPN (Natural Product Number) on your bottle",
      metaTitle: "How to Read a Health Canada NPN on Supplement Labels",
      metaDescription:
        "What a Canadian 8-digit NPN or DIN-HM confirms and does not prove, how extract ratios and Dried Herb Equivalent (DHE) work, and official cautions.",
      intro:
        "Look closely at any herbal capsule, tea extract, or vitamin bottle sold legally in pharmacies across Canada and Quebec: you will see an eight-digit NPN (Natural Product Number) or DIN-HM (Homeopathic Medicine Number). Knowing what Health Canada actually evaluated behind that number saves guesswork.",
      sections: [
        {
          heading: "NPN vs DIN-HM vs DIN — what the prefix tells you",
          paragraphs: [
            "A DIN (Drug Identification Number) marks a prescription or over-the-counter drug reviewed under the Food and Drug Regulations. An NPN marks a licensed Natural Health Product (vitamins, minerals, herbal remedies, amino acids, probiotics) authorised by Health Canada's Natural and Non-prescription Health Products Directorate (NNHPD).",
            "A DIN-HM marks a licensed homeopathic medicine. An active 8-digit licence tells you the manufacturer registered specific medicinal ingredients, recommended uses, potency, and mandatory risk statements — and that the product meets pre-market quality and contaminant standards.",
          ],
        },
        {
          heading: "What an NPN does NOT mean",
          paragraphs: [
            "An NPN does not mean 'free of drug interactions' or 'clinically proven against a prescription medicine'. Many licences rely on Compendium Monographs (pre-cleared traditional or literature summaries), and official Health Canada risk statements often require asking a health care practitioner if you take blood thinners, heart medication, or immunosuppressants.",
            "Also check the licence status in the Licensed Natural Health Products Database (LNHPD): a number printed on old inventory can belong to a discontinued licence, or a product reformulation may have changed strengths.",
          ],
        },
        {
          heading: "Decoding Extract Ratios and Dried Herb Equivalent (DHE)",
          paragraphs: [
            "Supplement labels frequently print lines such as '50 mg (20:1 extract, QCE/DHE 1,000 mg dried root)'. QCE / DHE stands for Quantity Crude Equivalent (or Dried Herb Equivalent): multiplying the 50 mg extract by the 20:1 concentration tells you each capsule corresponds roughly to 1,000 mg (1 g) of raw dried herb before extraction.",
            "Watch whether the label also states a standardized constituent — for instance 'standardized to 0.3% hypericin' or '95% curcuminoids'. Without standardization, two 500 mg capsules from different brands can deliver very different amounts of active chemistry.",
          ],
        },
        {
          heading: "Decode any bottle in seconds",
          paragraphs: [
            "Type the 8-digit NPN from your bottle into the HerbAlly NPN Decoder. It queries Health Canada's public LNHPD register in real time, displays the official English or French cautions and active medicinal ingredients, and automatically cross-checks matched herbs against your prescription drugs.",
          ],
        },
      ],
      sources: [HC_NHP, HC_LNHPD, NCCIH_WISE],
    },
    fr: {
      title:
        "Comment lire un numéro NPN de Santé Canada sur un flacon de plantes",
      metaTitle: "Lire un numéro NPN de Santé Canada sur un supplément",
      metaDescription:
        "Ce que confirme un NPN ou DIN-HM à 8 chiffres au Canada, ses limites, comment lire l’équivalent plante sèche (QBE/DHE) et les mises en garde.",
      intro:
        "Sur presque chaque flacon de plantes médicinales, vitamines ou tisanes thérapeutiques vendu au Canada et au Québec figure un numéro à huit chiffres : NPN (Numéro de produit naturel) ou DIN-HM (Médicament homéopathique). Savoir ce que Santé Canada a évalué derrière ce code évite bien des erreurs.",
      sections: [
        {
          heading: "NPN, DIN-HM ou DIN : lire le préfixe",
          paragraphs: [
            "Un DIN (Numéro d’identification de médicament) désigne un médicament d’ordonnance ou en vente libre. Un NPN désigne un produit de santé naturel homologué par la Direction des produits de santé naturels et sans ordonnance (DPSNSO) de Santé Canada : plantes médicinales, vitamines, minéraux, acides aminés ou probiotiques.",
            "Un DIN-HM identifie un médicament homéopathique homologué. Une licence active confirme que les ingrédients médicinaux, l’usage recommandé, la teneur et les énoncés de risque obligatoires ont été autorisés et répondent aux normes de qualité avant la mise en marché.",
          ],
        },
        {
          heading: "Ce qu’un NPN ne veut PAS dire",
          paragraphs: [
            "Un NPN ne signifie jamais « sans aucune interaction médicamenteuse ». De nombreuses homologations reposent sur les monographies du compendium de Santé Canada, lesquelles exigent justement d’inscrire des mises en garde (ex. : consulter un praticien si vous prenez des anticoagulants, des médicaments cardiaques ou des immunosuppresseurs).",
            "Il faut aussi vérifier que le statut de la licence est actif dans la BDPSNH : un vieux flacon ou un achat en ligne peut porter un numéro abandonné ou discontinué.",
          ],
        },
        {
          heading:
            "Décoder le ratio d’extrait et la quantité brute équivalente (QBE / DHE)",
          paragraphs: [
            "Une étiquette indique souvent « 50 mg (extrait 20:1, équivalent à 1 000 mg de racine séchée) ». La QBE (ou DHE en anglais) représente la quantité de plante brute sèche correspondant à l’extrait après concentration : ici, 50 mg × 20 = 1 g de plante séchée.",
            "Repérez également les composés standardisés (« normalisé à 0,3 % d’hypéricine » ou « 95 % de curcuminoïdes »). Sans standardisation, deux gélules de 500 mg de marques différentes peuvent contenir des quantités très variables de principes actifs.",
          ],
        },
        {
          heading: "Décodez votre flacon en quelques secondes",
          paragraphs: [
            "Saisissez le NPN à 8 chiffres de votre étiquette dans le Décodeur NPN HerbAlly. L’outil interroge directement le registre public de Santé Canada, affiche les ingrédients médicinaux et les avertissements officiels en français, puis relie les plantes reconnues à vos médicaments.",
          ],
        },
      ],
      sources: [HC_NHP, HC_LNHPD, NCCIH_WISE],
    },
    related: [
      {
        href: "/npn-checker",
        en: "Open Health Canada NPN Decoder",
        fr: "Ouvrir le Décodeur NPN",
      },
      {
        href: "/herb-drug-interactions",
        en: "My Stack Checker",
        fr: "Vérificateur complet",
      },
      { href: "/methodology", en: "Methodology", fr: "Méthodologie" },
    ],
  },
];
