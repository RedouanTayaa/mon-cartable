/* FRANÇAIS — pour ajouter du contenu, complétez les listes ci-dessous. */
import { pick, sample, shuffle, unique } from '@/lib/core';
import type { Activity, Question, Subject } from '@/lib/types';
import { calendarActivities } from './calendar';

const CONSONNES = ['b', 'd', 'f', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v'];
const VOYELLES = ['a', 'i', 'o', 'u', 'é'];

/** Mots découpés en syllabes (lecture syllabique) */
const MOTS = [
    { syl: ['lu', 'ne'], e: '🌙' },
    { syl: ['vé', 'lo'], e: '🚲' },
    { syl: ['to', 'ma', 'te'], e: '🍅' },
    { syl: ['ro', 'bot'], e: '🤖' },
    { syl: ['mo', 'to'], e: '🏍️' },
    { syl: ['ba', 'na', 'ne'], e: '🍌' },
    { syl: ['sa', 'la', 'de'], e: '🥗' },
    { syl: ['ca', 'fé'], e: '☕' },
    { syl: ['so', 'fa'], e: '🛋️' },
    { syl: ['la', 'ma'], e: '🦙' },
    { syl: ['pi', 'ra', 'te'], e: '🏴‍☠️' },
    { syl: ['ki', 'wi'], e: '🥝' },
    { syl: ['pa', 'pa'], e: '👨' },
    { syl: ['ma', 'la', 'de'], e: '🤒' },
];

/**
 * Noms pour les déterminants.
 *   g = genre (m/f)
 *   p = pluriel quand il n'est pas simplement « + s » (chevaux, gâteaux…)
 *   p: null = pas de pluriel dans l'exercice (ours, ananas : le pluriel ne se voit pas)
 */
type Nom = { w: string; e: string; g: 'm' | 'f'; p?: string | null };
const NOMS: Nom[] = [
    // commencent par une consonne
    { w: 'chat', e: '🐱', g: 'm' }, { w: 'chien', e: '🐶', g: 'm' },
    { w: 'ballon', e: '⚽', g: 'm' }, { w: 'gâteau', e: '🎂', g: 'm', p: 'gâteaux' },
    { w: 'soleil', e: '☀️', g: 'm', p: null }, { w: 'poisson', e: '🐟', g: 'm' },
    { w: 'lapin', e: '🐰', g: 'm' }, { w: 'cheval', e: '🐴', g: 'm', p: 'chevaux' },
    { w: 'vélo', e: '🚲', g: 'm' }, { w: 'bateau', e: '⛵', g: 'm', p: 'bateaux' },
    { w: 'crayon', e: '✏️', g: 'm' }, { w: 'livre', e: '📖', g: 'm' },
    { w: 'pomme', e: '🍎', g: 'f' }, { w: 'maison', e: '🏠', g: 'f' },
    { w: 'voiture', e: '🚗', g: 'f' }, { w: 'fleur', e: '🌸', g: 'f' },
    { w: 'banane', e: '🍌', g: 'f' }, { w: 'lune', e: '🌙', g: 'f', p: null },
    { w: 'fraise', e: '🍓', g: 'f' }, { w: 'vache', e: '🐮', g: 'f' },
    { w: 'tortue', e: '🐢', g: 'f' }, { w: 'girafe', e: '🦒', g: 'f' },
    { w: 'chaise', e: '🪑', g: 'f' }, { w: 'main', e: '✋', g: 'f' },
    // commencent par une voyelle → « l’ » au singulier
    { w: 'arbre', e: '🌳', g: 'm' }, { w: 'avion', e: '✈️', g: 'm' },
    { w: 'oiseau', e: '🐦', g: 'm', p: 'oiseaux' }, { w: 'éléphant', e: '🐘', g: 'm' },
    { w: 'escargot', e: '🐌', g: 'm' }, { w: 'œuf', e: '🥚', g: 'm' },
    { w: 'ours', e: '🐻', g: 'm', p: null }, { w: 'ananas', e: '🍍', g: 'm', p: null },
    { w: 'école', e: '🏫', g: 'f' }, { w: 'étoile', e: '⭐', g: 'f' },
    { w: 'orange', e: '🍊', g: 'f' }, { w: 'abeille', e: '🐝', g: 'f' },
    { w: 'araignée', e: '🕷️', g: 'f' }, { w: 'ambulance', e: '🚑', g: 'f' },
];

/** Phrase ou pas phrase ? */
const PHRASES = [
    { t: 'Le chat dort.', ok: true },
    { t: 'Papa lit un livre.', ok: true },
    { t: 'Je mange une pomme.', ok: true },
    { t: 'Le soleil brille.', ok: true },
    { t: 'Ma sœur joue au ballon.', ok: true },
    { t: 'Nous allons à l’école.', ok: true },
    { t: 'Le chien court vite.', ok: true },
    { t: 'Maman boit du lait.', ok: true },
    { t: 'dort chat Le.', ok: false, why: 'Les mots ne sont pas dans le bon ordre.' },
    { t: 'le chat dort', ok: false, why: 'Il manque la majuscule au début et le point à la fin.' },
    { t: 'Le lapin mange', ok: false, why: 'Il manque le point à la fin.' },
    { t: 'la pomme est rouge.', ok: false, why: 'Il manque la majuscule au début.' },
    { t: 'Le vélo mange la lune.', ok: false, why: 'Ça ne veut rien dire !' },
    { t: 'Pomme une la.', ok: false, why: 'Ça ne veut rien dire, les mots sont mélangés.' },
    { t: 'Le poisson nage', ok: false, why: 'Il manque le point à la fin.' },
    { t: 'école la à vais Je.', ok: false, why: 'Les mots ne sont pas dans le bon ordre.' },
];

/** Phrases à remettre dans l'ordre */
const PHRASES_ORDRE = [
    { e: '🐱', t: 'Le chat dort.' },
    { e: '🍎', t: 'Je mange une pomme.' },
    { e: '⚽', t: 'Le garçon joue au ballon.' },
    { e: '☀️', t: 'Le soleil brille.' },
    { e: '📖', t: 'Papa lit un livre.' },
    { e: '🐟', t: 'Le poisson nage.' },
    { e: '🌧️', t: 'Il pleut beaucoup.' },
    { e: '🚲', t: 'Mon frère a un vélo.' },
    { e: '🐦', t: 'L’oiseau chante.' },
    { e: '🏫', t: 'Je vais à l’école.' },
    { e: '🐶', t: 'Le chien court dans le jardin.' },
    { e: '🍲', t: 'Maman prépare le repas.' },
    { e: '🎨', t: 'Tu dessines un beau soleil.' },
    { e: '👶', t: 'Le bébé pleure fort.' },
    { e: '🥛', t: 'Adam boit un verre de lait.' },
    { e: '🎵', t: 'Lina chante une chanson.' },
    { e: '🐰', t: 'Le lapin mange une carotte.' },
    { e: '🧑‍🏫', t: 'Le maître écrit au tableau.' },
    { e: '🌙', t: 'La lune brille dans le ciel.' },
    { e: '🚗', t: 'Papa lave la voiture.' },
    { e: '🐦', t: 'Les oiseaux volent dans le ciel.' },
    { e: '🛏️', t: 'Je dors dans mon lit.' },
];

/** 'ma' → ['m', 'a'] (null si ce n'est pas une syllabe de nos listes) */
function splitSyllable(id: string): [string, string] | null {
    const c = id[0];
    const v = id.slice(1);
    return CONSONNES.includes(c) && VOYELLES.includes(v) ? [c, v] : null;
}

/* ---------- Assembler les sons ---------- */
function fusionQ(c: string, v: string): Question {
    const target = c + v;
    const set = new Set([target, v + c]); // piège : lettres inversées
    set.add(c + pick(VOYELLES.filter((x) => x !== v)));
    while (set.size < 4) set.add(pick(CONSONNES.filter((x) => x !== c)) + v);
    return {
        id: target, type: 'choice',
        prompt: { text: `${c} + ${v}` },
        choices: shuffle([...set]).map((x) => ({ label: x })),
        answer: target, choiceClass: 'syllables',
        reveal: `${c} + ${v} = ${target}`, afterSay: target,
    };
}

const fusion: Activity = {
    id: 'fusion', icon: '🧩', title: 'Assembler les sons', subtitle: 'm + a = ma',
    instruction: { text: 'Assemble les deux lettres. Quelle syllabe ça fait ?' },
    make: () => unique(8, () => fusionQ(pick(CONSONNES), pick(VOYELLES))),
    makeFor: (id) => {
        const s = splitSyllable(id);
        return s ? fusionQ(...s) : null;
    },
};

/* ---------- Écoute la syllabe ---------- */
function syllableQ(c: string, v: string): Question {
    const target = c + v;
    const set = new Set([target]);
    set.add(c + pick(VOYELLES.filter((x) => x !== v))); // même consonne
    set.add(pick(CONSONNES.filter((x) => x !== c)) + v); // même voyelle
    while (set.size < 4) set.add(pick(CONSONNES) + pick(VOYELLES));
    return {
        id: target, type: 'choice',
        prompt: { emoji: '👂' }, say: target,
        choices: shuffle([...set]).map((x) => ({ label: x })),
        answer: target, choiceClass: 'syllables',
    };
}

const syllabes: Activity = {
    id: 'syllabes', icon: '👂', title: 'Écoute la syllabe', subtitle: 'ba, li, mo…',
    instruction: { text: 'Écoute bien et touche la syllabe que tu entends.' },
    make: () => unique(8, () => syllableQ(pick(CONSONNES), pick(VOYELLES))),
    makeFor: (id) => {
        const s = splitSyllable(id);
        return s ? syllableQ(...s) : null;
    },
};

/* ---------- Je lis des mots ---------- */
function readWordQ(m: (typeof MOTS)[number]): Question {
    const word = m.syl.join('');
    const others = sample(MOTS.filter((x) => x !== m), 3);
    return {
        id: word, type: 'choice',
        // syllabes en couleurs alternées, comme en classe
        prompt: { visual: <div className="syl-word">{m.syl.map((x, i) => <span key={i} className={`s${i % 2}`}>{x}</span>)}</div> },
        say: word, autoSay: false, // exercice de lecture : la voix seulement si besoin
        choices: shuffle([m, ...others]).map((x) => ({ label: x.e, value: x.syl.join('') })),
        answer: word, choiceClass: 'emojis', afterSay: word,
    };
}

const lireMots: Activity = {
    id: 'lire-mots', icon: '📖', title: 'Je lis des mots', subtitle: 'lu-ne, vé-lo…',
    instruction: { text: 'Lis le mot syllabe par syllabe, puis touche la bonne image.' },
    make: () => sample(MOTS, 8).map(readWordQ),
    makeFor: (id) => {
        const m = MOTS.find((x) => x.syl.join('') === id);
        return m ? readWordQ(m) : null;
    },
};

/* ---------- Les déterminants : un, une, des, le, la, l’, les ---------- */
const startsWithVowel = (w: string) => /^[aeiouyàâéèêëîïôœù]/i.test(w);
const pluralOf = (n: Nom) => (n.p === undefined ? `${n.w}s` : n.p);

/**
 * indefini : un / une / des — défini : le / la / l’ / les
 * L'identifiant est le nom tel qu'il est écrit (« chat », « chats », « arbre ») :
 * c'est ce que l'enfant doit observer (pluriel ? voyelle ?).
 */
function determinantQ(n: Nom, indefini: boolean, pluriel: boolean): Question {
    const shown = pluriel ? pluralOf(n)! : n.w;
    let ans: string;
    if (pluriel) ans = indefini ? 'des' : 'les';
    else if (indefini) ans = n.g === 'm' ? 'un' : 'une';
    else ans = startsWithVowel(n.w) ? 'l’' : n.g === 'm' ? 'le' : 'la';
    const groupe = ans === 'l’' ? `l’${shown}` : `${ans} ${shown}`;

    let explain: string;
    if (pluriel) explain = `Il y en a plusieurs : « ${shown} » finit par ${shown.at(-1)}. On dit « ${groupe} ».`;
    else if (ans === 'l’') explain = `« ${n.w} » commence par une voyelle (${n.w[0]}) : on écrit « ${groupe} ».`;
    else explain = `« ${n.w} » est ${n.g === 'm' ? 'masculin' : 'féminin'} : on dit « ${groupe} ».`;

    return {
        id: shown, type: 'choice',
        // plusieurs images pour le pluriel
        prompt: { emoji: pluriel ? n.e.repeat(3) : n.e, text: `… ${shown}` }, say: shown,
        choices: (indefini ? ['un', 'une', 'des'] : ['le', 'la', 'l’', 'les']).map((o) => ({ label: o })),
        answer: ans, choiceClass: 'words',
        reveal: groupe, afterSay: groupe,
        explain,
    };
}

const NOMS_PLURIEL = NOMS.filter((n) => n.p !== null);
const NOMS_CONSONNE = NOMS.filter((n) => !startsWithVowel(n.w));
const NOMS_VOYELLE = NOMS.filter((n) => startsWithVowel(n.w));

const determinants: Activity = {
    id: 'determinants', icon: '🏷️', title: 'Les déterminants', subtitle: 'un, une, des, le, la, l’, les',
    instruction: {
        text: 'Choisis le bon petit mot devant le nom.',
        help: 'Regarde s’il y en a un ou plusieurs, et si le mot commence par une voyelle (a, e, i, o, u, é…).',
    },
    // 10 questions : 5 avec un / une / des, 5 avec le / la / l’ / les
    make: () => {
        const plan: [Nom[], boolean, boolean][] = [
            [NOMS, true, false], [NOMS, true, false], [NOMS, true, false], // un / une
            [NOMS_PLURIEL, true, true], [NOMS_PLURIEL, true, true], // des
            [NOMS_CONSONNE, false, false], [NOMS_CONSONNE, false, false], // le / la
            [NOMS_VOYELLE, false, false], [NOMS_VOYELLE, false, false], // l’
            [NOMS_PLURIEL, false, true], // les
        ];
        return shuffle(unique(10, (i) => {
            const [pool, indefini, pluriel] = plan[i];
            return determinantQ(pick(pool), indefini, pluriel);
        }));
    },
    makeFor: (id) => {
        const singulier = NOMS.find((x) => x.w === id);
        if (singulier) return determinantQ(singulier, Math.random() < 0.5, false);
        const pl = NOMS_PLURIEL.find((x) => pluralOf(x) === id);
        return pl ? determinantQ(pl, Math.random() < 0.5, true) : null;
    },
};

/* ---------- C'est une phrase ? ---------- */
function phraseQ(p: (typeof PHRASES)[number]): Question {
    const explain = p.ok ? 'Oui ! Une majuscule, un point, et elle veut dire quelque chose.' : `Non ! ${p.why}`;
    return {
        id: p.t, type: 'choice',
        prompt: { text: p.t }, say: p.t, autoSay: false,
        choices: [{ label: '✅ Oui', value: true }, { label: '❌ Non', value: false }],
        answer: p.ok, choiceClass: 'yesno',
        explain, afterSay: explain,
    };
}

const phrase: Activity = {
    id: 'phrase', icon: '✍️', title: 'C’est une phrase ?', subtitle: 'Majuscule, point, sens',
    instruction: {
        text: 'Est-ce que c’est une vraie phrase ?',
        help: 'Une phrase commence par une majuscule, finit par un point et veut dire quelque chose.',
    },
    make: () => shuffle([...sample(PHRASES.filter((p) => p.ok), 4), ...sample(PHRASES.filter((p) => !p.ok), 4)]).map(phraseQ),
    makeFor: (id) => {
        const p = PHRASES.find((x) => x.t === id);
        return p ? phraseQ(p) : null;
    },
};

/* ---------- Range les mots ---------- */
function orderQ(p: (typeof PHRASES_ORDRE)[number]): Question {
    return {
        id: p.t, type: 'order',
        // pas de `say` : la phrase n'est pas lue avant, l'enfant la construit en lisant
        prompt: { emoji: p.e },
        pieces: p.t.split(' '),
        sayPieces: false, // les mots touchés ne sont pas lus non plus
        afterSay: p.t, // lue seulement une fois la phrase remise en ordre
    };
}

const rangeMots: Activity = {
    id: 'range-mots', icon: '🔀', title: 'Range les mots', subtitle: 'Construire une phrase',
    instruction: { text: 'Touche les mots dans l’ordre pour faire une phrase.' },
    make: () => sample(PHRASES_ORDRE, 6).map(orderQ),
    makeFor: (id) => {
        const p = PHRASES_ORDRE.find((x) => x.t === id);
        return p ? orderQ(p) : null;
    },
};

/* =========================================================================
   LES SONS COMPLEXES : ou, on, an/en, in, oi, ch
   ========================================================================= */
/** spoken : écriture que la voix prononce bien seule ; exemple : mot jamais proposé en réponse */
const SONS = [
    { son: 'ou', ecrit: 'ou', spoken: 'ou', exemple: 'loup' },
    { son: 'on', ecrit: 'on', spoken: 'on', exemple: 'ballon' },
    { son: 'an', ecrit: 'an / en', spoken: 'en', exemple: 'maman' },
    { son: 'in', ecrit: 'in / ain', spoken: 'hein', exemple: 'lapin' },
    { son: 'oi', ecrit: 'oi', spoken: 'oie', exemple: 'étoile' },
    { son: 'ch', ecrit: 'ch', spoken: 'che', exemple: 'chat' },
];

/** Images et sons qu'on y entend (toutes les images sont faciles à nommer) */
const IMAGES_SONS: { w: string; e: string; sons: string[] }[] = [
    { w: 'loup', e: '🐺', sons: ['ou'] }, { w: 'poule', e: '🐔', sons: ['ou'] },
    { w: 'bouche', e: '👄', sons: ['ou', 'ch'] }, { w: 'souris', e: '🐭', sons: ['ou'] },
    { w: 'ours', e: '🐻', sons: ['ou'] }, { w: 'mouton', e: '🐑', sons: ['ou', 'on'] },
    { w: 'ballon', e: '⚽', sons: ['on'] }, { w: 'avion', e: '✈️', sons: ['on'] },
    { w: 'maison', e: '🏠', sons: ['on'] }, { w: 'poisson', e: '🐟', sons: ['oi', 'on'] },
    { w: 'cochon', e: '🐷', sons: ['on', 'ch'] }, { w: 'bonbon', e: '🍬', sons: ['on'] },
    { w: 'éléphant', e: '🐘', sons: ['an'] }, { w: 'maman', e: '👩', sons: ['an'] },
    { w: 'dent', e: '🦷', sons: ['an'] }, { w: 'serpent', e: '🐍', sons: ['an'] },
    { w: 'gant', e: '🧤', sons: ['an'] }, { w: 'tente', e: '⛺', sons: ['an'] },
    { w: 'lapin', e: '🐰', sons: ['in'] }, { w: 'sapin', e: '🎄', sons: ['in'] },
    { w: 'raisin', e: '🍇', sons: ['in'] }, { w: 'pain', e: '🍞', sons: ['in'] },
    { w: 'main', e: '✋', sons: ['in'] }, { w: 'dauphin', e: '🐬', sons: ['in'] },
    { w: 'poire', e: '🍐', sons: ['oi'] }, { w: 'étoile', e: '⭐', sons: ['oi'] },
    { w: 'oiseau', e: '🐦', sons: ['oi'] }, { w: 'voiture', e: '🚗', sons: ['oi'] },
    { w: 'chat', e: '🐱', sons: ['ch'] }, { w: 'chien', e: '🐶', sons: ['ch', 'in'] },
    { w: 'cheval', e: '🐴', sons: ['ch'] }, { w: 'chaise', e: '🪑', sons: ['ch'] },
    { w: 'vache', e: '🐮', sons: ['ch'] }, { w: 'chocolat', e: '🍫', sons: ['ch'] },
];

function sonQ(son: (typeof SONS)[number], mot: (typeof IMAGES_SONS)[number]): Question {
    // 3 images où l'on n'entend PAS ce son
    const autres = sample(IMAGES_SONS.filter((x) => !x.sons.includes(son.son)), 3);
    const text = `Où entends-tu le son ${son.spoken} ? Comme dans ${son.exemple}.`;
    return {
        id: `${son.son} : ${mot.w}`, type: 'choice',
        prompt: { visual: <div className="sound-chip">{son.ecrit}</div> },
        say: text,
        choices: shuffle([mot, ...autres]).map((x) => ({ label: x.e, value: x.w })),
        answer: mot.w, choiceClass: 'emojis',
        reveal: mot.w, explain: `On entend « ${son.ecrit} » dans « ${mot.w} ».`, afterSay: mot.w,
    };
}

const sons: Activity = {
    id: 'sons', icon: '🔊', title: 'Les sons', subtitle: 'ou, on, an, in, oi, ch',
    instruction: { text: 'Écoute le son et touche l’image où tu l’entends.', help: 'Le bouton 🔊 répète le son.' },
    make: () => unique(8, () => {
        const son = pick(SONS);
        const mot = pick(IMAGES_SONS.filter((x) => x.sons.includes(son.son) && x.w !== son.exemple));
        return sonQ(son, mot);
    }),
    makeFor: (id) => {
        const [s, w] = id.split(' : ');
        const son = SONS.find((x) => x.son === s);
        const mot = IMAGES_SONS.find((x) => x.w === w);
        return son && mot && mot.sons.includes(son.son) ? sonQ(son, mot) : null;
    },
};

/* =========================================================================
   b, d, p, q — les lettres miroirs
   ========================================================================= */
const MIROIRS = ['b', 'd', 'p', 'q'];
const VOY_MIROIR = ['a', 'i', 'o', 'u'];

function miroirQ(id: string): Question | null {
    const [kind, x] = id.split(' : ');
    if (kind === 'lettre' && MIROIRS.includes(x)) {
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: x,
            choices: shuffle(MIROIRS).map((l) => ({ label: l })), answer: x, choiceClass: 'letters',
            reveal: x, afterSay: x,
        };
    }
    if (kind === 'syllabe' && ['b', 'd', 'p'].includes(x[0]) && VOY_MIROIR.includes(x.slice(1))) {
        const v = x.slice(1);
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: x,
            choices: shuffle(['b', 'd', 'p']).map((l) => ({ label: l + v })), answer: x, choiceClass: 'letters',
            reveal: x, afterSay: x,
        };
    }
    return null;
}

const miroirs: Activity = {
    id: 'bdpq', icon: '🪞', title: 'b, d, p, q', subtitle: 'Les lettres qui se ressemblent',
    instruction: { text: 'Écoute bien et touche la bonne lettre ou la bonne syllabe.', help: 'Regarde bien de quel côté est le rond !' },
    make: () => unique(8, (i) => (i < 3
        ? miroirQ(`lettre : ${pick(MIROIRS)}`)!
        : miroirQ(`syllabe : ${pick(['b', 'd', 'p'])}${pick(VOY_MIROIR)}`)!)),
    makeFor: miroirQ,
};

/* =========================================================================
   DICTÉE AU CLAVIER — des mots qui s'écrivent comme ils se prononcent
   ========================================================================= */
const DICTEE = [
    { w: 'lune', e: '🌙' }, { w: 'moto', e: '🏍️' }, { w: 'papa', e: '👨' }, { w: 'lama', e: '🦙' },
    { w: 'sofa', e: '🛋️' }, { w: 'café', e: '☕' }, { w: 'vélo', e: '🚲' }, { w: 'mur', e: '🧱' },
    { w: 'sac', e: '👜' }, { w: 'bol', e: '🥣' }, { w: 'judo', e: '🥋' }, { w: 'midi', e: '🕛' },
    { w: 'cube', e: '🧊' }, { w: 'tomate', e: '🍅' }, { w: 'banane', e: '🍌' }, { w: 'salade', e: '🥗' },
    { w: 'tulipe', e: '🌷' }, { w: 'olive', e: '🫒' }, { w: 'pirate', e: '🏴‍☠️' }, { w: 'malade', e: '🤒' },
];

function dicteeQ(m: (typeof DICTEE)[number]): Question {
    return {
        id: m.w, type: 'write',
        prompt: { emoji: m.e }, say: m.w,
        answer: m.w, reveal: m.w, afterSay: m.w,
    };
}

const dictee: Activity = {
    id: 'dictee', icon: '⌨️', title: 'La dictée', subtitle: 'Écrire au clavier',
    instruction: {
        text: 'Écoute le mot et écris-le au clavier.',
        help: 'Appuie sur « Entrée » ou sur « Vérifier ». Le bouton 🔊 répète le mot.',
    },
    // d'abord 3 mots courts, puis 3 plus longs
    make: () => [
        ...sample(DICTEE.filter((m) => m.w.length <= 4), 3),
        ...sample(DICTEE.filter((m) => m.w.length > 4), 3),
    ].map(dicteeQ),
    makeFor: (id) => {
        const m = DICTEE.find((x) => x.w === id);
        return m ? dicteeQ(m) : null;
    },
};

/* =========================================================================
   JE LIS, JE COMPRENDS — une phrase, trois images qui se ressemblent
   ========================================================================= */
const LECTURES: { t: string; e: string }[][] = [
    [{ t: 'Le chat dort.', e: '🐱💤' }, { t: 'Le chien dort.', e: '🐶💤' }, { t: 'Le chat mange.', e: '🐱🍽️' }],
    [{ t: 'La fille lit un livre.', e: '👧📖' }, { t: 'Le garçon lit un livre.', e: '👦📖' }, { t: 'La fille mange une pomme.', e: '👧🍎' }],
    [{ t: 'Il pleut.', e: '🌧️' }, { t: 'Il fait beau.', e: '☀️' }, { t: 'Il neige.', e: '❄️' }],
    [{ t: 'Papa conduit la voiture.', e: '👨🚗' }, { t: 'Maman conduit la voiture.', e: '👩🚗' }, { t: 'Papa fait du vélo.', e: '👨🚲' }],
    [{ t: 'Le poisson est dans l’eau.', e: '🐟🌊' }, { t: 'L’oiseau est dans le ciel.', e: '🐦☁️' }, { t: 'Le chat est sur le lit.', e: '🐱🛏️' }],
    [{ t: 'Le bébé pleure.', e: '👶😭' }, { t: 'Le bébé rit.', e: '👶😄' }, { t: 'Le bébé dort.', e: '👶💤' }],
    [{ t: 'La pomme est rouge.', e: '🍎' }, { t: 'La pomme est verte.', e: '🍏' }, { t: 'La banane est jaune.', e: '🍌' }],
    [{ t: 'Le chien court.', e: '🐕💨' }, { t: 'Le chien boit.', e: '🐕💧' }, { t: 'Le chat court.', e: '🐈💨' }],
];

function lectureQ(groupe: (typeof LECTURES)[number], cible: (typeof LECTURES)[number][number]): Question {
    return {
        id: cible.t, type: 'choice',
        // pas de voix avant : c'est un exercice de lecture
        prompt: { text: cible.t },
        choices: shuffle(groupe).map((x) => ({ label: x.e, value: x.t })),
        answer: cible.t, choiceClass: 'emojis', afterSay: cible.t,
    };
}

const comprendre: Activity = {
    id: 'comprendre', icon: '🧐', title: 'Je lis, je comprends', subtitle: 'La phrase et son image',
    instruction: { text: 'Lis la phrase et touche l’image qui va avec.', help: 'Lis bien chaque mot : les images se ressemblent !' },
    make: () => sample(LECTURES, 8).map((g) => lectureQ(g, pick(g))),
    makeFor: (id) => {
        const g = LECTURES.find((x) => x.some((y) => y.t === id));
        return g ? lectureQ(g, g.find((y) => y.t === id)!) : null;
    },
};

/* =========================================================================
   LES RIMES — des mots qui finissent par le même son
   ========================================================================= */
const RIMES: { w: string; e: string }[][] = [
    [{ w: 'chat', e: '🐱' }, { w: 'rat', e: '🐀' }],
    [{ w: 'lune', e: '🌙' }, { w: 'plume', e: '🪶' }],
    [{ w: 'souris', e: '🐭' }, { w: 'lit', e: '🛏️' }, { w: 'riz', e: '🍚' }],
    [{ w: 'bateau', e: '⛵' }, { w: 'gâteau', e: '🎂' }, { w: 'vélo', e: '🚲' }, { w: 'moto', e: '🏍️' }],
    [{ w: 'maison', e: '🏠' }, { w: 'poisson', e: '🐟' }, { w: 'camion', e: '🚚' }, { w: 'ballon', e: '⚽' }],
    [{ w: 'lapin', e: '🐰' }, { w: 'sapin', e: '🎄' }, { w: 'raisin', e: '🍇' }, { w: 'train', e: '🚂' }],
    [{ w: 'loup', e: '🐺' }, { w: 'chou', e: '🥬' }, { w: 'kangourou', e: '🦘' }],
    [{ w: 'chaussette', e: '🧦' }, { w: 'fourchette', e: '🍴' }, { w: 'trompette', e: '🎺' }],
    [{ w: 'poule', e: '🐔' }, { w: 'boule', e: '🎱' }],
    [{ w: 'banane', e: '🍌' }, { w: 'cabane', e: '🛖' }],
];

function rimeQ(groupe: (typeof RIMES)[number], cible: (typeof RIMES)[number][number]): Question {
    const bonne = pick(groupe.filter((x) => x !== cible));
    // deux pièges pris dans deux autres familles de rimes
    const pieges = sample(RIMES.filter((g) => g !== groupe), 2).map((g) => pick(g));
    return {
        id: cible.w, type: 'choice',
        prompt: { emoji: cible.e, text: cible.w }, say: `Quel mot rime avec ${cible.w} ?`,
        choices: shuffle([bonne, ...pieges]).map((x) => ({ label: `${x.e} ${x.w}`, value: x.w })),
        answer: bonne.w, choiceClass: 'words',
        explain: `« ${cible.w} » et « ${bonne.w} » finissent par le même son.`,
        afterSay: `${cible.w}, ${bonne.w}`,
    };
}

const rimes: Activity = {
    id: 'rimes', icon: '🎵', title: 'Les rimes', subtitle: 'chat, rat…',
    instruction: { text: 'Trouve le mot qui rime : il finit par le même son.' },
    make: () => unique(8, () => {
        const g = pick(RIMES);
        return rimeQ(g, pick(g));
    }),
    makeFor: (id) => {
        const g = RIMES.find((x) => x.some((y) => y.w === id));
        return g ? rimeQ(g, g.find((y) => y.w === id)!) : null;
    },
};

/* =========================================================================
   LES ÉCRITURES — majuscule, minuscule, cursive
   ========================================================================= */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'.split('');
/** Lettres qui se ressemblent : de bons pièges */
const LETTRES_PROCHES = [['b', 'd', 'p', 'q'], ['m', 'n', 'u', 'r'], ['i', 'l', 'j', 't'], ['a', 'o', 'e', 'c'],
    ['f', 't', 'l'], ['v', 'w', 'y'], ['h', 'k', 'n'], ['g', 'q', 'y'], ['s', 'z', 'x']];

function lettresPieges(l: string): string[] {
    const proches = (LETTRES_PROCHES.find((g) => g.includes(l)) ?? []).filter((x) => x !== l);
    const set = new Set([l, ...sample(proches, 2)]);
    while (set.size < 4) set.add(pick(ALPHABET));
    return shuffle([...set]);
}
const Cursive = ({ children }: { children: string }) => <span className="cursive">{children}</span>;

function ecritureQ(id: string): Question | null {
    const [kind, x] = id.split(' : ');
    if (kind === 'majuscule' && ALPHABET.includes(x)) {
        return {
            id, type: 'choice',
            prompt: { visual: <div className="big-letter">{x.toUpperCase()}</div> },
            choices: lettresPieges(x).map((l) => ({ label: l })), answer: x, choiceClass: 'letters',
            reveal: `${x.toUpperCase()} → ${x}`, afterSay: x,
        };
    }
    if (kind === 'cursive' && ALPHABET.includes(x)) {
        return {
            id, type: 'choice',
            prompt: { visual: <div className="big-letter">{x}</div> },
            choices: lettresPieges(x).map((l) => ({ label: <Cursive>{l}</Cursive>, value: l })), answer: x, choiceClass: 'letters',
            reveal: `${x} → en cursive`, afterSay: x,
        };
    }
    if (kind === 'mot') {
        const m = MOTS.find((w) => w.syl.join('') === x);
        if (!m) return null;
        return {
            id, type: 'choice',
            // le mot écrit en cursive, comme au tableau : l'enfant le lit seul
            prompt: { visual: <div className="cursive-word"><Cursive>{x}</Cursive></div> },
            choices: shuffle([m, ...sample(MOTS.filter((w) => w !== m), 3)]).map((w) => ({ label: w.e, value: w.syl.join('') })),
            answer: x, choiceClass: 'emojis', reveal: x, afterSay: x,
        };
    }
    return null;
}

const ecritures: Activity = {
    id: 'ecritures', icon: '✒️', title: 'Les écritures', subtitle: 'A, a et l’écriture attachée',
    instruction: {
        text: 'Trouve la même lettre, ou lis le mot écrit en attaché.',
        help: 'Majuscule (A), minuscule (a) et cursive, l’écriture attachée du cahier.',
    },
    make: () => unique(8, (i) => {
        if (i < 3) return ecritureQ(`majuscule : ${pick(ALPHABET)}`)!;
        if (i < 6) return ecritureQ(`cursive : ${pick(ALPHABET)}`)!;
        return ecritureQ(`mot : ${pick(MOTS).syl.join('')}`)!;
    }),
    makeFor: ecritureQ,
};

/* =========================================================================
   LES SYLLABES DIFFICILES — bra, cli, tro…
   ========================================================================= */
const GROUPES = ['bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr', 'pl', 'pr', 'tr', 'vr'];
const VOY_GROUPES = ['a', 'i', 'o', 'u'];
/** Mots qui contiennent ces syllabes, découpés comme en classe */
const MOTS_DIFFICILES = [
    { syl: ['cra', 'be'], e: '🦀' }, { syl: ['ti', 'gre'], e: '🐯' }, { syl: ['li', 'vre'], e: '📖' },
    { syl: ['zè', 'bre'], e: '🦓' }, { syl: ['glo', 'be'], e: '🌍' }, { syl: ['plu', 'me'], e: '🪶' },
    { syl: ['cro', 'co', 'di', 'le'], e: '🐊' }, { syl: ['bro', 'sse'], e: '🪥' }, { syl: ['clé'], e: '🔑' },
    { syl: ['frai', 'se'], e: '🍓' }, { syl: ['dra', 'gon'], e: '🐉' }, { syl: ['fleur'], e: '🌸' },
];

function difficileQ(id: string): Question | null {
    const [kind, x] = id.split(' : ');
    if (kind === 'son') {
        const g = x.slice(0, 2);
        const v = x.slice(2);
        if (!GROUPES.includes(g) || !VOY_GROUPES.includes(v)) return null;
        // pièges : la voyelle au milieu (bar), l ↔ r (bla), une autre consonne (dra)
        const autre = pick(GROUPES.filter((y) => y[1] === g[1] && y !== g));
        const set = new Set([x, g[0] + v + g[1], g[0] + (g[1] === 'l' ? 'r' : 'l') + v, autre + v]);
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: x,
            choices: shuffle([...set]).map((label) => ({ label })), answer: x, choiceClass: 'syllables',
            reveal: x, explain: `« ${x} » : on entend ${g[0]} et ${g[1]} collés, puis ${v}.`, afterSay: x,
        };
    }
    if (kind === 'mot') {
        const m = MOTS_DIFFICILES.find((w) => w.syl.join('') === x);
        if (!m) return null;
        return {
            id, type: 'choice',
            prompt: { visual: <div className="syl-word">{m.syl.map((y, i) => <span key={i} className={`s${i % 2}`}>{y}</span>)}</div> },
            choices: shuffle([m, ...sample(MOTS_DIFFICILES.filter((w) => w !== m), 3)]).map((w) => ({ label: w.e, value: w.syl.join('') })),
            answer: x, choiceClass: 'emojis', afterSay: x,
        };
    }
    return null;
}

const difficiles: Activity = {
    id: 'syllabes-difficiles', icon: '🧱', title: 'Syllabes difficiles', subtitle: 'bra, cli, tro…',
    instruction: { text: 'Écoute ou lis bien : deux consonnes se suivent !', help: 'Écoute la syllabe et touche-la, ou lis le mot et touche l’image.' },
    make: () => unique(8, (i) => (i < 5
        ? difficileQ(`son : ${pick(GROUPES)}${pick(VOY_GROUPES)}`)!
        : difficileQ(`mot : ${pick(MOTS_DIFFICILES).syl.join('')}`)!)),
    makeFor: difficileQ,
};

/* =========================================================================
   PETITES HISTOIRES — lire un court texte et répondre
   ========================================================================= */
const HISTOIRES: { titre: string; texte: string; questions: { q: string; bonne: string; autres: string[] }[] }[] = [
    {
        titre: 'Mimi',
        texte: 'Léo a un chat. Le chat s’appelle Mimi. Mimi est noire. Elle dort sur le lit.',
        questions: [
            { q: 'Comment s’appelle le chat ?', bonne: 'Mimi', autres: ['Léo', 'Lili'] },
            { q: 'De quelle couleur est Mimi ?', bonne: 'noire', autres: ['blanche', 'rousse'] },
            { q: 'Où dort Mimi ?', bonne: 'sur le lit', autres: ['sous la table', 'dans le jardin'] },
        ],
    },
    {
        titre: 'À l’école',
        texte: 'Ce matin, Sami va à l’école. Il prend son cartable. Il marche avec sa maman. Il fait beau.',
        questions: [
            { q: 'Où va Sami ?', bonne: 'à l’école', autres: ['au parc', 'à la plage'] },
            { q: 'Avec qui marche Sami ?', bonne: 'avec sa maman', autres: ['avec son papa', 'avec sa sœur'] },
            { q: 'Quel temps fait-il ?', bonne: 'Il fait beau.', autres: ['Il pleut.', 'Il neige.'] },
        ],
    },
    {
        titre: 'Le goûter',
        texte: 'Lina mange une pomme rouge. Puis elle boit du lait. Elle n’a plus faim.',
        questions: [
            { q: 'Que mange Lina ?', bonne: 'une pomme', autres: ['une banane', 'un gâteau'] },
            { q: 'Que boit Lina ?', bonne: 'du lait', autres: ['du jus', 'de l’eau'] },
        ],
    },
    {
        titre: 'Le petit lapin',
        texte: 'Le petit lapin cherche une carotte. Il la trouve dans le jardin. Il est content.',
        questions: [
            { q: 'Que cherche le lapin ?', bonne: 'une carotte', autres: ['une pomme', 'un os'] },
            { q: 'Où trouve-t-il la carotte ?', bonne: 'dans le jardin', autres: ['dans la cuisine', 'dans la forêt'] },
            { q: 'Comment est le lapin ?', bonne: 'content', autres: ['triste', 'fâché'] },
        ],
    },
    {
        titre: 'À la plage',
        texte: 'Papa et Adam vont à la plage. Adam fait un château de sable. Papa nage dans la mer.',
        questions: [
            { q: 'Où vont Papa et Adam ?', bonne: 'à la plage', autres: ['à la montagne', 'au marché'] },
            { q: 'Que fait Adam ?', bonne: 'un château de sable', autres: ['un gâteau', 'un dessin'] },
            { q: 'Qui nage dans la mer ?', bonne: 'Papa', autres: ['Adam', 'Maman'] },
        ],
    },
    {
        titre: 'L’anniversaire',
        texte: 'C’est l’anniversaire de Nour. Elle a sept ans. Il y a un gros gâteau avec des bougies.',
        questions: [
            { q: 'Quel âge a Nour ?', bonne: 'sept ans', autres: ['six ans', 'huit ans'] },
            { q: 'Qu’y a-t-il sur le gâteau ?', bonne: 'des bougies', autres: ['des fraises', 'des fleurs'] },
        ],
    },
];

function histoireQ(h: number, n: number): Question | null {
    const histoire = HISTOIRES[h];
    const q = histoire?.questions[n];
    if (!q) return null;
    return {
        id: `${histoire.titre} : ${n + 1}`, type: 'choice',
        // c'est un exercice de lecture : rien n'est lu à voix haute avant la réponse
        prompt: {
            visual: (
                <div className="histoire">
                    <p className="histoire-texte">{histoire.texte}</p>
                    <p className="histoire-question">{q.q}</p>
                </div>
            ),
        },
        choices: shuffle([q.bonne, ...q.autres]).map((label) => ({ label })), answer: q.bonne, choiceClass: 'sentences',
        afterSay: `${q.q} ${q.bonne}`,
    };
}

const histoires: Activity = {
    id: 'histoires', icon: '📚', title: 'Petites histoires', subtitle: 'Lire et comprendre',
    instruction: { text: 'Lis la petite histoire, puis réponds à la question.', help: 'Tu peux relire l’histoire autant de fois que tu veux.' },
    // 3 histoires, avec toutes leurs questions, dans l'ordre
    make: () => sample(HISTOIRES.map((_, i) => i), 3).flatMap((h) => HISTOIRES[h].questions.map((_, n) => histoireQ(h, n)!)),
    makeFor: (id) => {
        const [titre, n] = id.split(' : ');
        const h = HISTOIRES.findIndex((x) => x.titre === titre);
        return h >= 0 ? histoireQ(h, Number(n) - 1) : null;
    },
};

/* =========================================================================
   DICTÉE DE PHRASES — écrire une petite phrase au clavier
   ========================================================================= */
const PHRASES_DICTEE = [
    { t: 'Le chat dort.', e: '🐱💤' }, { t: 'Papa a un vélo.', e: '👨🚲' }, { t: 'Je mange une pomme.', e: '🍎' },
    { t: 'Lina lit un livre.', e: '👧📖' }, { t: 'Il fait beau.', e: '☀️' }, { t: 'Le bébé dort.', e: '👶💤' },
    { t: 'Sami a une moto.', e: '🏍️' }, { t: 'La lune brille.', e: '🌙' }, { t: 'Le chien court.', e: '🐕💨' },
    { t: 'Maman a un sac.', e: '👩👜' },
];

function dicteePhraseQ(p: (typeof PHRASES_DICTEE)[number]): Question {
    return {
        id: p.t, type: 'write',
        prompt: { emoji: p.e }, say: p.t,
        answer: p.t, reveal: p.t, afterSay: p.t,
        explain: 'Une phrase commence par une majuscule et finit par un point.',
    };
}

const dicteePhrases: Activity = {
    id: 'dictee-phrases', icon: '📝', title: 'Dictée de phrases', subtitle: 'Écrire une phrase au clavier',
    instruction: {
        text: 'Écoute la phrase et écris-la au clavier.',
        help: 'La touche ⇧ (majuscule) sert à écrire la majuscule. Le bouton 🔊 répète la phrase.',
    },
    make: () => sample(PHRASES_DICTEE, 5).map(dicteePhraseQ),
    makeFor: (id) => {
        const p = PHRASES_DICTEE.find((x) => x.t === id);
        return p ? dicteePhraseQ(p) : null;
    },
};

/* =========================================================================
   TROUVE LE VERBE — toucher le verbe dans la phrase
   ========================================================================= */
/** v = position du verbe dans la phrase (0 = premier mot) ; qui = qui fait l'action */
const PHRASES_VERBE = [
    { t: 'Le chat dort sur le lit.', v: 2, qui: 'le chat' },
    { t: 'Papa lit un livre.', v: 1, qui: 'Papa' },
    { t: 'Je mange une pomme.', v: 1, qui: 'je' },
    { t: 'Lina chante une chanson.', v: 1, qui: 'Lina' },
    { t: 'Le chien court dans le jardin.', v: 2, qui: 'le chien' },
    { t: 'Maman prépare le repas.', v: 1, qui: 'Maman' },
    { t: 'Les oiseaux volent dans le ciel.', v: 2, qui: 'les oiseaux' },
    { t: 'Nous jouons au ballon.', v: 1, qui: 'nous' },
    { t: 'Tu dessines un soleil.', v: 1, qui: 'tu' },
    { t: 'Le bébé pleure.', v: 2, qui: 'le bébé' },
    { t: 'Sami regarde un dessin animé.', v: 1, qui: 'Sami' },
    { t: 'La fille saute à la corde.', v: 2, qui: 'la fille' },
    { t: 'Le poisson nage dans l’eau.', v: 2, qui: 'le poisson' },
    { t: 'Adam boit du lait.', v: 1, qui: 'Adam' },
    { t: 'Les enfants rient.', v: 2, qui: 'les enfants' },
    { t: 'Le maître écrit au tableau.', v: 2, qui: 'le maître' },
];

function verbeQ(p: (typeof PHRASES_VERBE)[number]): Question {
    const mots = p.t.split(' ');
    const verbe = mots[p.v].replace(/[.!?]$/, '');
    return {
        id: p.t, type: 'choice',
        // les mots restent dans l'ordre de la phrase : l'enfant touche le verbe
        prompt: { emoji: '👆' },
        choices: mots.map((m, i) => ({ label: m, value: i })), answer: p.v, choiceClass: 'phrase-mots',
        reveal: `Le verbe : ${verbe}`,
        explain: `« ${verbe} », c’est l’action : c’est ce que fait ${p.qui}.`,
        afterSay: `${p.t} Le verbe, c'est ${verbe}.`,
    };
}

const verbe: Activity = {
    id: 'verbe', icon: '🏃', title: 'Trouve le verbe', subtitle: 'Le mot de l’action',
    instruction: {
        text: 'Touche le verbe dans la phrase.',
        help: 'Le verbe, c’est l’action : ce que fait quelqu’un ou quelque chose (dort, mange, court…).',
    },
    make: () => sample(PHRASES_VERBE, 8).map(verbeQ),
    makeFor: (id) => {
        const p = PHRASES_VERBE.find((x) => x.t === id);
        return p ? verbeQ(p) : null;
    },
};

/* ---------- Jours, mois, hier / aujourd'hui / demain ---------- */
const calendrier = calendarActivities({
    days: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
    months: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    yesterday: 'hier', today: 'aujourd’hui', tomorrow: 'demain',
    daysActivity: {
        title: 'Les jours de la semaine', subtitle: 'lundi, mardi…',
        instruction: { text: 'Réponds aux questions sur les jours de la semaine.' },
    },
    monthsActivity: {
        title: 'Les mois de l’année', subtitle: 'janvier, février…',
        instruction: { text: 'Réponds aux questions sur les mois de l’année.' },
    },
    timeActivity: {
        title: 'Hier, aujourd’hui, demain', subtitle: 'Se repérer dans le temps',
        instruction: { text: 'Hier, c’est le jour avant aujourd’hui. Demain, c’est le jour après.' },
    },
    order: (k) => (k === 'day' ? 'Range les jours dans l’ordre.' : 'Range les mois dans l’ordre.'),
    after: (k, x) => (k === 'day' ? `Quel jour vient après ${x} ?` : `Quel mois vient après ${x} ?`),
    before: (k, x) => (k === 'day' ? `Quel jour vient avant ${x} ?` : `Quel mois vient avant ${x} ?`),
    askTomorrow: (d) => `Aujourd’hui, c’est ${d}. Demain, ce sera… ?`,
    askYesterday: (d) => `Aujourd’hui, c’est ${d}. Hier, c’était… ?`,
    askTodayFromYesterday: (d) => `Hier, c’était ${d}. Aujourd’hui, c’est… ?`,
    askTodayFromTomorrow: (d) => `Demain, ce sera ${d}. Aujourd’hui, c’est… ?`,
    whichWord: 'Comment s’appelle ce jour ?',
    realToday: 'Et en vrai, quel jour sommes-nous aujourd’hui ?',
}, 'fr-FR');

export const francais: Subject = {
    id: 'francais', name: 'Français', icon: '📘', color: '#3B82F6', lang: 'fr-FR',
    activities: [fusion, syllabes, sons, miroirs, difficiles, ecritures, lireMots, comprendre, histoires, dictee, dicteePhrases, rimes, determinants, phrase, rangeMots, verbe, ...calendrier],
};
