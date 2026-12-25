/* ARABE — العربية : consignes en arabe (comme à l'école) avec une aide en français. */
import { inWordForms, lettersOf, neverJoinsNext, possibleForms, writeForm, type LetterForm, type LetterInWord } from '@/lib/arabic';
import { pick, sample, shuffle, unique } from '@/lib/core';
import type { Activity, Question, Subject } from '@/lib/types';
import { calendarActivities } from './calendar';

/** l = la lettre, n = son nom (lu par la voix) */
const LETTRES = [
    { l: 'ا', n: 'أَلِف' }, { l: 'ب', n: 'بَاء' }, { l: 'ت', n: 'تَاء' }, { l: 'ث', n: 'ثَاء' },
    { l: 'ج', n: 'جِيم' }, { l: 'ح', n: 'حَاء' }, { l: 'خ', n: 'خَاء' }, { l: 'د', n: 'دَال' },
    { l: 'ذ', n: 'ذَال' }, { l: 'ر', n: 'رَاء' }, { l: 'ز', n: 'زَاي' }, { l: 'س', n: 'سِين' },
    { l: 'ش', n: 'شِين' }, { l: 'ص', n: 'صَاد' }, { l: 'ض', n: 'ضَاد' }, { l: 'ط', n: 'طَاء' },
    { l: 'ظ', n: 'ظَاء' }, { l: 'ع', n: 'عَيْن' }, { l: 'غ', n: 'غَيْن' }, { l: 'ف', n: 'فَاء' },
    { l: 'ق', n: 'قَاف' }, { l: 'ك', n: 'كَاف' }, { l: 'ل', n: 'لَام' }, { l: 'م', n: 'مِيم' },
    { l: 'ن', n: 'نُون' }, { l: 'ه', n: 'هَاء' }, { l: 'و', n: 'وَاو' }, { l: 'ي', n: 'يَاء' },
];

/** Lettres qui se ressemblent (pièges utiles pour apprendre à bien regarder) */
const RESSEMBLANTES = [
    ['ب', 'ت', 'ث', 'ن', 'ي'], ['ج', 'ح', 'خ'], ['د', 'ذ'], ['ر', 'ز'],
    ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'], ['ف', 'ق'],
];

/**
 * Mots : `syl` = syllabes dans l'ordre (le mot entier est reconstitué automatiquement),
 *        `w`   = mot entier quand on ne le découpe pas (lettre doublée « ّ » par exemple).
 *        `g`   = genre : 'm' (هٰذَا) ou 'f' (هٰذِهِ). Sans `g`, le mot n'est pas utilisé dans
 *                l'exercice هٰذَا / هٰذِهِ (ex. أَرْنَبٌ, qui s'emploie aux deux genres).
 */
type MotBrut = { syl?: string[]; w?: string; e: string; g?: 'm' | 'f' };

const MOTS = ([
    { syl: ['بَا', 'بٌ'], e: '🚪', g: 'm' },
    { syl: ['قَ', 'لَ', 'مٌ'], e: '✏️', g: 'm' },
    { syl: ['كِ', 'تَا', 'بٌ'], e: '📖', g: 'm' },
    { syl: ['شَمْ', 'سٌ'], e: '☀️', g: 'f' },
    { syl: ['قَ', 'مَ', 'رٌ'], e: '🌙', g: 'm' },
    { syl: ['سَ', 'مَ', 'كَةٌ'], e: '🐟', g: 'f' },
    { syl: ['وَرْ', 'دَةٌ'], e: '🌹', g: 'f' },
    { syl: ['أَرْ', 'نَبٌ'], e: '🐰' },
    { syl: ['جَ', 'مَ', 'لٌ'], e: '🐪', g: 'm' },
    { syl: ['بَيْ', 'تٌ'], e: '🏠', g: 'm' },
    { syl: ['كُ', 'رَةٌ'], e: '⚽', g: 'f' },
    { syl: ['حِ', 'صَا', 'نٌ'], e: '🐴', g: 'm' },
    { syl: ['شَ', 'جَ', 'رَةٌ'], e: '🌳', g: 'f' },
    { syl: ['مَوْ', 'زٌ'], e: '🍌', g: 'm' },
    { syl: ['دَ', 'جَا', 'جَةٌ'], e: '🐔', g: 'f' },
    { syl: ['كَلْ', 'بٌ'], e: '🐶', g: 'm' },
    { syl: ['حَ', 'لِي', 'بٌ'], e: '🥛', g: 'm' },
    { syl: ['بَ', 'قَ', 'رَةٌ'], e: '🐮', g: 'f' },
    { syl: ['فِي', 'لٌ'], e: '🐘', g: 'm' },
    { w: 'قِطٌّ', e: '🐱', g: 'm' },
    { w: 'تُفَّاحَةٌ', e: '🍎', g: 'f' },
    { w: 'سَيَّارَةٌ', e: '🚗', g: 'f' },
    { w: 'طَائِرَةٌ', e: '✈️', g: 'f' },
    { w: 'ثَعْلَبٌ', e: '🦊', g: 'm' },
    { w: 'خُبْزٌ', e: '🍞', g: 'm' },
    { w: 'ذِئْبٌ', e: '🐺', g: 'm' },
    { w: 'زَيْتُونٌ', e: '🫒', g: 'm' },
    { w: 'صَقْرٌ', e: '🦅', g: 'm' },
    { w: 'ضِفْدَعٌ', e: '🐸', g: 'm' },
    { w: 'ظَرْفٌ', e: '✉️', g: 'm' },
    { w: 'عَيْنٌ', e: '👁️', g: 'f' },
    { w: 'غَيْمَةٌ', e: '☁️', g: 'f' },
    { w: 'نَحْلَةٌ', e: '🐝', g: 'f' },
    { w: 'يَدٌ', e: '✋', g: 'f' },
    { w: 'هَاتِفٌ', e: '📱', g: 'm' },
    { w: 'طَبْلٌ', e: '🥁', g: 'm' },
    { w: 'ذُرَةٌ', e: '🌽', g: 'f' },
    { w: 'فَأْرٌ', e: '🐭', g: 'm' },
    { w: 'لَيْمُونٌ', e: '🍋', g: 'm' },
    { w: 'نَمِرٌ', e: '🐯', g: 'm' },
    { w: 'عِنَبٌ', e: '🍇', g: 'm' },
    { w: 'زَرَافَةٌ', e: '🦒', g: 'f' },
    { w: 'أُذُنٌ', e: '👂', g: 'f' },
    { w: 'نَارٌ', e: '🔥', g: 'f' },
] satisfies MotBrut[]).map((m: MotBrut) => ({ ...m, w: m.w ?? m.syl!.join('') }));

/* ---------- Les lettres ---------- */
function letterQ(L: (typeof LETTRES)[number]): Question {
    const group = RESSEMBLANTES.find((g) => g.includes(L.l)) ?? [];
    const set = new Set([L.l, ...sample(group.filter((x) => x !== L.l), 2)]);
    while (set.size < 4) set.add(pick(LETTRES).l);
    return {
        id: L.l, type: 'choice',
        prompt: { emoji: '👂' }, say: L.n,
        choices: shuffle([...set]).map((l) => ({ label: l })),
        answer: L.l, choiceClass: 'letters', choiceLang: 'ar',
        reveal: `${L.l} : ${L.n}`, afterSay: L.n,
    };
}

const lettres: Activity = {
    id: 'lettres', icon: '🔤', title: 'Les lettres', native: 'الْحُرُوفُ',
    instruction: { text: 'اِسْتَمِعْ وَاخْتَرِ الْحَرْفَ الصَّحِيحَ', help: 'Écoute et choisis la bonne lettre.' },
    make: () => sample(LETTRES, 8).map(letterQ),
    makeFor: (id) => {
        const L = LETTRES.find((x) => x.l === id);
        return L ? letterQ(L) : null;
    },
};

/* ---------- Les formes des lettres ---------- */
const LETTRE_PAR_CARACTERE = new Map(LETTRES.map((L) => [L.l, L]));
const FORMES: LetterForm[] = ['isolated', 'initial', 'medial', 'final'];

/** Toutes les (mot, lettre) utilisables : la lettre doit avoir une seule forme dans le mot */
const FORM_CANDIDATES = MOTS.flatMap((m) => {
    const ls = lettersOf(m.w);
    return ls
        .filter((t, i) => LETTRE_PAR_CARACTERE.has(t.letter)
            && ls.findIndex((o) => o.letter === t.letter) === i // une seule fois par mot
            && ls.every((o) => o.letter !== t.letter || o.form === t.form))
        .map((t) => ({ m, t, ls }));
});

/** Phrase d'explication (pour le parent et l'enfant) */
function explainForm(t: LetterInWord, ls: LetterInWord[]): string {
    const L = t.letter;
    const f = writeForm(L, t.form);
    const prev = ls[t.index - 1]?.letter;
    const first = t.index === 0;
    const last = t.index === ls.length - 1;
    switch (t.form) {
        case 'initial':
            return first
                ? `Le ${L} est au début du mot et s'attache à la lettre suivante : ${f}`
                : `Le ${L} vient après ${prev}, qui ne s'attache pas à la suivante : il s'écrit comme au début d'un mot : ${f}`;
        case 'medial':
            return `Le ${L} est attaché des deux côtés : ${f}`;
        case 'final':
            return last
                ? `Le ${L} est à la fin du mot, attaché à la lettre d'avant : ${f}`
                : `Le ${L} est attaché à la lettre d'avant, mais il ne s'attache jamais à la suivante : ${f}`;
        default:
            if (first) return `Le ${L} ne s'attache jamais à la lettre suivante : il reste seul : ${f}`;
            return `Le ${L} vient après ${prev}, qui ne s'attache pas${last ? ', et il est à la fin du mot' : `, et lui non plus ne s'attache pas`} : il reste seul : ${f}`;
    }
}

function formQ(c: (typeof FORM_CANDIDATES)[number]): Question {
    const L = LETTRE_PAR_CARACTERE.get(c.t.letter)!;
    return {
        id: `${c.m.w}|${L.l}`, type: 'choice',
        prompt: {
            visual: (
                <div className="forms-q">
                    <div className="prompt-emoji">{c.m.e}</div>
                    <div className="forms-word ar" dir="rtl">{c.m.w}</div>
                    <div className="forms-target ar" dir="rtl">الْحَرْفُ: <b>{L.l}</b></div>
                </div>
            ),
        },
        say: `${c.m.w}، ${L.n}`,
        // toujours dans le même ordre, comme le tableau du manuel : seule, début, milieu, fin
        choices: possibleForms(L.l).map((f) => ({ label: writeForm(L.l, f), value: f })),
        answer: c.t.form, choiceClass: 'letters', choiceLang: 'ar',
        explain: explainForm(c.t, c.ls),
        afterSay: c.m.w,
    };
}

const formes: Activity = {
    id: 'formes', icon: '🔠', title: 'Les formes des lettres', native: 'أَشْكَالُ الْحُرُوفِ',
    instruction: {
        text: 'كَيْفَ يُكْتَبُ هٰذَا الْحَرْفُ فِي الْكَلِمَةِ؟',
        help: 'Comment s’écrit la lettre dans ce mot ? Seule (ب), au début (بـ), au milieu (ـبـ) ou à la fin (ـب).',
    },
    // on choisit d'abord la forme, pour que les 4 formes reviennent aussi souvent
    make: () => unique(8, () => {
        const form = pick(FORMES);
        const pool = FORM_CANDIDATES.filter((c) => c.t.form === form);
        return formQ(pick(pool.length ? pool : FORM_CANDIDATES));
    }),
    makeFor: (id) => {
        const [w, l] = id.split('|');
        const c = FORM_CANDIDATES.find((x) => x.m.w === w && x.t.letter === l);
        return c ? formQ(c) : null;
    },
};

/* ---------- Les mots ---------- */
function vocabQ(m: (typeof MOTS)[number]): Question {
    return {
        id: m.w, type: 'choice',
        // pas de `say` : l'enfant lit le mot seul ; la voix le prononce après la bonne réponse
        prompt: { text: m.w },
        choices: shuffle([m, ...sample(MOTS.filter((x) => x !== m), 3)]).map((x) => ({ label: x.e, value: x.w })),
        answer: m.w, choiceClass: 'emojis', afterSay: m.w,
    };
}

const vocabulaire: Activity = {
    id: 'vocabulaire', icon: '🖼️', title: 'Les mots', native: 'الْمُفْرَدَاتُ',
    instruction: {
        text: 'اِقْرَأِ الْكَلِمَةَ وَاخْتَرِ الصُّورَةَ الْمُنَاسِبَةَ',
        help: 'Lis le mot et choisis la bonne image.',
    },
    make: () => sample(MOTS, 8).map(vocabQ),
    makeFor: (id) => {
        const m = MOTS.find((x) => x.w === id);
        return m ? vocabQ(m) : null;
    },
};

/* ---------- Range les syllabes ---------- */
function syllablesQ(m: (typeof MOTS)[number]): Question {
    return {
        id: m.w, type: 'order',
        // pas de `say` : le mot n'est pas lu avant, l'enfant doit le trouver lui-même
        prompt: { emoji: m.e },
        pieces: m.syl!, joined: m.w,
        display: inWordForms(m.syl!), // قَـ ـلَـ ـمٌ : chaque syllabe avec sa forme dans le mot
        afterSay: m.w, // lu seulement une fois le mot reconstitué
        sayPieces: false, // les syllabes ne sont pas lues non plus : l'enfant lit seul
    };
}

const syllabes: Activity = {
    id: 'syllabes', icon: '🧩', title: 'Range les syllabes', native: 'رَتِّبِ الْمَقَاطِعَ',
    instruction: {
        text: 'رَتِّبِ الْمَقَاطِعَ لِتُكَوِّنَ الْكَلِمَةَ',
        help: 'Remets les syllabes dans l’ordre pour former le mot (de droite à gauche).',
    },
    make: () => sample(MOTS.filter((m) => m.syl), 6).map(syllablesQ),
    makeFor: (id) => {
        const m = MOTS.find((x) => x.w === id && x.syl);
        return m ? syllablesQ(m) : null;
    },
};

/* ---------- هٰذَا / هٰذِهِ — masculin ou féminin ---------- */
const HADHA = 'هٰذَا';
const HADHIHI = 'هٰذِهِ';

function hadhaQ(m: (typeof MOTS)[number]): Question {
    const demonstratif = m.g === 'f' ? HADHIHI : HADHA;
    const phrase = `${demonstratif} ${m.w}`;
    const explain = m.g === 'm'
        ? `${m.w} est masculin : on dit ${HADHA}.`
        : m.w.includes('ة')
            ? `${m.w} finit par ة : c’est féminin, on dit ${HADHIHI}.`
            : `${m.w} est féminin, même sans ة : on dit ${HADHIHI}.`;
    return {
        id: m.w, type: 'choice',
        // rien n'est lu avant : l'enfant lit le mot et réfléchit au genre
        prompt: {
            visual: (
                <div className="hadha">
                    <div className="prompt-emoji">{m.e}</div>
                    <div className="hadha-line ar" dir="rtl"><span className="hadha-blank">؟</span> {m.w}</div>
                </div>
            ),
        },
        choices: [{ label: HADHA, value: 'm' }, { label: HADHIHI, value: 'f' }],
        answer: m.g!, choiceClass: 'calendar', choiceLang: 'ar',
        reveal: phrase, afterSay: phrase,
        explain,
    };
}

const hadha: Activity = {
    id: 'hadha', icon: '👆', title: 'Masculin ou féminin', native: `${HADHA} أَمْ ${HADHIHI}؟`,
    instruction: {
        text: `اِخْتَرْ: ${HADHA} أَمْ ${HADHIHI}؟`,
        help: `${HADHA} devant un nom masculin, ${HADHIHI} devant un nom féminin (souvent terminé par ة).`,
    },
    // 5 masculins et 5 féminins, dont un féminin sans ة (شَمْسٌ, يَدٌ, عَيْنٌ…)
    make: () => {
        const masc = sample(MOTS.filter((m) => m.g === 'm'), 5);
        const femSans = sample(MOTS.filter((m) => m.g === 'f' && !m.w.includes('ة')), 1);
        const femAvec = sample(MOTS.filter((m) => m.g === 'f' && m.w.includes('ة')), 4);
        return shuffle([...masc, ...femSans, ...femAvec]).map(hadhaQ);
    },
    makeFor: (id) => {
        const m = MOTS.find((x) => x.w === id && x.g);
        return m ? hadhaQ(m) : null;
    },
};

/* ---------- الْأَعْدَادُ — les nombres de 0 à 10 ---------- */
// Chiffres écrits 1, 2, 3… comme dans les manuels marocains.
const NOMBRES = ['صِفْرٌ', 'وَاحِدٌ', 'اِثْنَانِ', 'ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'خَمْسَةٌ', 'سِتَّةٌ', 'سَبْعَةٌ', 'ثَمَانِيَةٌ', 'تِسْعَةٌ', 'عَشَرَةٌ'];

/** 4 nombres proposés : le bon, ses voisins et un au hasard (entre 0 et 10) */
function numberOptions(n: number): number[] {
    const set = new Set([n]);
    for (const x of shuffle([n - 1, n + 1, n - 2, n + 2])) {
        if (set.size >= 3) break;
        if (x >= 0 && x <= 10) set.add(x);
    }
    while (set.size < 4) set.add(Math.floor(Math.random() * 11));
    return shuffle([...set]);
}

/** Le chiffre et autant d'étoiles à compter */
const Quantity = ({ n }: { n: number }) => (
    <div className="quantity">
        <div className="num">{n}</div>
        {n > 0 && <div className="objs">{Array.from({ length: n }, (_, i) => <span key={i} className="obj">⭐</span>)}</div>}
    </div>
);

type NumberKind = 'écoute' | 'lis' | 'chiffre' | 'ordre';

function numberQ(kind: NumberKind, n: number): Question | null {
    if (n < 0 || n > 10) return null;
    const word = NOMBRES[n];
    const id = `${kind} : ${n}`;
    switch (kind) {
        case 'écoute': // entendre le nombre → toucher le chiffre
            return {
                id, type: 'choice', prompt: { emoji: '👂' }, say: word,
                choices: numberOptions(n).map((x) => ({ label: x })), answer: n, choiceClass: 'numbers',
                reveal: `${n} : ${word}`, afterSay: word,
            };
        case 'lis': // lire le mot (sans la voix) → toucher le chiffre
            return {
                id, type: 'choice', prompt: { text: word },
                choices: numberOptions(n).map((x) => ({ label: x })), answer: n, choiceClass: 'numbers',
                afterSay: word,
            };
        case 'chiffre': // voir le chiffre → choisir le mot écrit
            return {
                id, type: 'choice', prompt: { visual: <Quantity n={n} /> },
                choices: numberOptions(n).map((x) => ({ label: NOMBRES[x], value: x })), answer: n,
                choiceClass: 'calendar', choiceLang: 'ar',
                afterSay: word,
            };
        case 'ordre': { // ranger 4 nombres qui se suivent
            if (n > 7) return null;
            const pieces = NOMBRES.slice(n, n + 4);
            return {
                id, type: 'order', prompt: { emoji: '🔢' },
                pieces, sayPieces: false, afterSay: pieces.join('، '),
            };
        }
    }
}

const NUMBER_KINDS: NumberKind[] = ['écoute', 'lis', 'chiffre', 'ordre'];

const nombres: Activity = {
    id: 'nombres', icon: '🔢', title: 'Les nombres', native: 'الْأَعْدَادُ', subtitle: 'de 0 à 10',
    instruction: {
        text: 'اِخْتَرِ الْجَوَابَ الصَّحِيحَ',
        help: 'Écoute ou lis le nombre en arabe, choisis le bon chiffre ou le bon mot, ou range les nombres dans l’ordre (de droite à gauche).',
    },
    // 2 questions de chaque sorte, mélangées
    make: () => shuffle(unique(8, (i) => {
        const kind = NUMBER_KINDS[i % 4];
        return numberQ(kind, Math.floor(Math.random() * (kind === 'ordre' ? 8 : 11)))!;
    })),
    makeFor: (id) => {
        const [kind, n] = id.split(' : ');
        return NUMBER_KINDS.includes(kind as NumberKind) ? numberQ(kind as NumberKind, Number(n)) : null;
    },
};

/* =========================================================================
   LES CONSIGNES — comprendre ce que demande la maîtresse
   ========================================================================= */
const CONSIGNES = [
    { w: 'اُكْتُبْ', e: '✍️', fr: 'écris' }, { w: 'اِقْرَأْ', e: '📖', fr: 'lis' },
    { w: 'لَوِّنْ', e: '🖍️', fr: 'colorie' }, { w: 'أَحِطْ', e: '⭕', fr: 'entoure' },
    { w: 'صِلْ', e: '🔗', fr: 'relie' }, { w: 'رَتِّبْ', e: '🔢', fr: 'range dans l’ordre' },
    { w: 'اُرْسُمْ', e: '🎨', fr: 'dessine' }, { w: 'اِسْتَمِعْ', e: '👂', fr: 'écoute' },
    { w: 'اُنْقُلْ', e: '📝', fr: 'recopie' }, { w: 'قُصَّ', e: '✂️', fr: 'découpe' },
    { w: 'اُشْطُبْ', e: '❌', fr: 'barre' }, { w: 'أَكْمِلْ', e: '🧩', fr: 'complète' },
    { w: 'اِخْتَرْ', e: '☑️', fr: 'choisis' },
];

/** lis : la consigne est écrite (sans voix) — écoute : la consigne est dite */
function consigneQ(kind: 'lis' | 'écoute', c: (typeof CONSIGNES)[number]): Question {
    return {
        id: `${kind} : ${c.w}`, type: 'choice',
        prompt: kind === 'lis' ? { text: c.w } : { emoji: '👂' },
        say: kind === 'écoute' ? c.w : undefined,
        choices: shuffle([c, ...sample(CONSIGNES.filter((x) => x !== c), 3)]).map((x) => ({ label: x.e, value: x.w })),
        answer: c.w, choiceClass: 'emojis',
        reveal: kind === 'écoute' ? c.w : undefined,
        explain: `${c.w} = ${c.fr}`, afterSay: c.w,
    };
}

const consignes: Activity = {
    id: 'consignes', icon: '📋', title: 'Les consignes', native: 'التَّعْلِيمَاتُ',
    instruction: {
        text: 'اِخْتَرِ الصُّورَةَ الْمُنَاسِبَةَ',
        help: 'Comprendre les consignes de la classe : lis ou écoute la consigne, puis choisis l’image.',
    },
    make: () => sample(CONSIGNES, 8).map((c, i) => consigneQ(i % 2 === 0 ? 'lis' : 'écoute', c)),
    makeFor: (id) => {
        const [kind, w] = id.split(' : ');
        const c = CONSIGNES.find((x) => x.w === w);
        return c && (kind === 'lis' || kind === 'écoute') ? consigneQ(kind, c) : null;
    },
};

/* =========================================================================
   LES VOYELLES — fatha, kasra, damma, et les voyelles longues
   ========================================================================= */
const LETTRES_SON = [
    { l: 'ب', t: 'b' }, { l: 'ت', t: 't' }, { l: 'د', t: 'd' }, { l: 'ر', t: 'r' }, { l: 'س', t: 's' },
    { l: 'ف', t: 'f' }, { l: 'ك', t: 'k' }, { l: 'ل', t: 'l' }, { l: 'م', t: 'm' }, { l: 'ن', t: 'n' },
];
const COURTES = [
    { mark: 'َ', nom: 'la fatha', son: 'a' },
    { mark: 'ِ', nom: 'la kasra', son: 'i' },
    { mark: 'ُ', nom: 'la damma', son: 'ou' },
];
/** voyelle longue = voyelle courte + ا / ي / و */
const LONGUES = [
    { suite: 'َا', son: 'â' }, { suite: 'ِي', son: 'î' }, { suite: 'ُو', son: 'oû' },
];

function voyelleQ(id: string): Question | null {
    const [kind, syl] = id.split(' : ');
    const L = LETTRES_SON.find((x) => x.l === syl?.[0]);
    if (!L) return null;
    if (kind === 'courte') {
        const v = COURTES.find((x) => L.l + x.mark === syl);
        if (!v) return null;
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: syl,
            choices: shuffle(COURTES).map((x) => ({ label: L.l + x.mark })), answer: syl,
            choiceClass: 'letters', choiceLang: 'ar',
            reveal: syl, explain: `${syl} se lit « ${L.t}${v.son} » : ${v.nom} donne le son « ${v.son} ».`, afterSay: syl,
        };
    }
    if (kind === 'longue') {
        const v = LONGUES.findIndex((x) => L.l + x.suite === syl);
        if (v < 0) return null;
        // piège : la même voyelle, mais courte
        const choix = [...LONGUES.map((x) => L.l + x.suite), L.l + COURTES[v].mark];
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: syl,
            choices: shuffle(choix).map((x) => ({ label: x })), answer: syl,
            choiceClass: 'letters', choiceLang: 'ar',
            reveal: syl, explain: `${syl} se lit « ${L.t}${LONGUES[v].son} » : le son est long.`, afterSay: syl,
        };
    }
    return null;
}

const voyelles: Activity = {
    id: 'voyelles', icon: '🎶', title: 'Les voyelles', native: 'الْحَرَكَاتُ',
    instruction: {
        text: 'اِسْتَمِعْ وَاخْتَرِ الْمَقْطَعَ الصَّحِيحَ',
        help: 'Écoute : fatha ( َ ) = a, kasra ( ِ ) = i, damma ( ُ ) = ou. Avec ا, ي, و le son est long.',
    },
    make: () => unique(8, (i) => {
        const L = pick(LETTRES_SON);
        return i < 5
            ? voyelleQ(`courte : ${L.l + pick(COURTES).mark}`)!
            : voyelleQ(`longue : ${L.l + pick(LONGUES).suite}`)!;
    }),
    makeFor: voyelleQ,
};

/* =========================================================================
   LA DICTÉE — écouter un mot et l'écrire avec les syllabes
   ========================================================================= */
function dicteeQ(m: (typeof MOTS)[number]): Question {
    return {
        id: m.w, type: 'order',
        prompt: { emoji: '👂' }, say: m.w,
        pieces: m.syl!, joined: m.w,
        display: inWordForms(m.syl!), sayPieces: false,
        afterSay: m.w,
    };
}

const dictee: Activity = {
    id: 'dictee', icon: '✍️', title: 'La dictée', native: 'الْإِمْلَاءُ',
    instruction: {
        text: 'اِسْتَمِعْ إِلَى الْكَلِمَةِ وَاكْتُبْهَا بِالْمَقَاطِعِ',
        help: 'Écoute le mot, puis range les syllabes pour l’écrire (de droite à gauche).',
    },
    make: () => sample(MOTS.filter((m) => m.syl), 6).map(dicteeQ),
    makeFor: (id) => {
        const m = MOTS.find((x) => x.w === id && x.syl);
        return m ? dicteeQ(m) : null;
    },
};

/* =========================================================================
   THÈMES DE VOCABULAIRE — une question sur deux écoutée, une sur deux lue
   ========================================================================= */
const THEMES_AR: { id: string; icon: string; title: string; native: string; words: [string, string][] }[] = [
    {
        id: 'couleurs', icon: '🎨', title: 'Les couleurs', native: 'الْأَلْوَانُ',
        words: [['أَحْمَرُ', '🔴'], ['أَزْرَقُ', '🔵'], ['أَخْضَرُ', '🟢'], ['أَصْفَرُ', '🟡'], ['أَسْوَدُ', '⚫'],
            ['أَبْيَضُ', '⚪'], ['بُرْتُقَالِيٌّ', '🟠'], ['بَنَفْسَجِيٌّ', '🟣'], ['بُنِّيٌّ', '🟤']],
    },
    {
        id: 'famille', icon: '👨‍👩‍👧', title: 'La famille', native: 'الْأُسْرَةُ',
        words: [['أَبٌ', '👨'], ['أُمٌّ', '👩'], ['أَخٌ', '👦'], ['أُخْتٌ', '👧'], ['جَدٌّ', '👴'], ['جَدَّةٌ', '👵'], ['رَضِيعٌ', '👶']],
    },
    {
        id: 'ecole', icon: '🏫', title: 'L’école', native: 'الْمَدْرَسَةُ',
        words: [['دَفْتَرٌ', '📓'], ['مِسْطَرَةٌ', '📏'], ['مِقَصٌّ', '✂️'], ['مِحْفَظَةٌ', '🎒'], ['كُرْسِيٌّ', '🪑'],
            ['قَلَمٌ', '✏️'], ['كِتَابٌ', '📖'], ['مَدْرَسَةٌ', '🏫'], ['مُعَلِّمٌ', '🧑‍🏫'], ['حَاسُوبٌ', '💻']],
    },
    {
        id: 'corps', icon: '🖐️', title: 'Le corps', native: 'الْجِسْمُ',
        words: [['عَيْنٌ', '👁️'], ['أُذُنٌ', '👂'], ['أَنْفٌ', '👃'], ['فَمٌ', '👄'], ['يَدٌ', '✋'],
            ['رِجْلٌ', '🦵'], ['قَدَمٌ', '🦶'], ['شَعْرٌ', '💇'], ['سِنٌّ', '🦷']],
    },
];

function themeQ(theme: (typeof THEMES_AR)[number], kind: 'lis' | 'écoute', w: string): Question | null {
    const found = theme.words.find(([x]) => x === w);
    if (!found) return null;
    const others = sample(theme.words.filter(([x]) => x !== w), 3);
    return {
        id: `${kind} : ${w}`, type: 'choice',
        prompt: kind === 'lis' ? { text: w } : { emoji: '👂' },
        say: kind === 'écoute' ? w : undefined,
        choices: shuffle([found, ...others]).map(([x, e]) => ({ label: e, value: x })),
        answer: w, choiceClass: 'emojis',
        reveal: kind === 'écoute' ? w : undefined, afterSay: w,
    };
}

const themesAr: Activity[] = THEMES_AR.map((theme) => ({
    id: theme.id, icon: theme.icon, title: theme.title, native: theme.native,
    instruction: { text: 'اِخْتَرِ الصُّورَةَ الْمُنَاسِبَةَ', help: 'Lis ou écoute le mot, puis choisis la bonne image.' },
    make: () => sample(theme.words, Math.min(8, theme.words.length))
        .map(([w], i) => themeQ(theme, i % 2 === 0 ? 'écoute' : 'lis', w)!),
    makeFor: (id) => {
        const [kind, w] = id.split(' : ');
        return kind === 'lis' || kind === 'écoute' ? themeQ(theme, kind, w) : null;
    },
}));

/* =========================================================================
   أَقْرَأُ وَأَفْهَمُ — lire une phrase et choisir l'image
   ========================================================================= */
const LECTURES_AR: { t: string; e: string }[][] = [
    [{ t: 'اَلْوَلَدُ يَقْرَأُ.', e: '👦📖' }, { t: 'اَلْبِنْتُ تَقْرَأُ.', e: '👧📖' }, { t: 'اَلْوَلَدُ يَأْكُلُ.', e: '👦🍽️' }],
    [{ t: 'اَلْقِطُّ نَائِمٌ.', e: '🐱💤' }, { t: 'اَلْكَلْبُ نَائِمٌ.', e: '🐶💤' }, { t: 'اَلْقِطُّ يَأْكُلُ.', e: '🐱🍽️' }],
    [{ t: 'اَلتُّفَّاحَةُ حَمْرَاءُ.', e: '🍎' }, { t: 'اَلتُّفَّاحَةُ خَضْرَاءُ.', e: '🍏' }, { t: 'اَلْمَوْزَةُ صَفْرَاءُ.', e: '🍌' }],
    [{ t: 'أَبِي يَسُوقُ السَّيَّارَةَ.', e: '👨🚗' }, { t: 'أُمِّي تَسُوقُ السَّيَّارَةَ.', e: '👩🚗' }, { t: 'أَبِي يَرْكَبُ الدَّرَّاجَةَ.', e: '👨🚲' }],
    [{ t: 'اَلسَّمَكَةُ فِي الْمَاءِ.', e: '🐟🌊' }, { t: 'اَلطَّائِرُ فِي السَّمَاءِ.', e: '🐦☁️' }, { t: 'اَلْقِطُّ عَلَى السَّرِيرِ.', e: '🐱🛏️' }],
    [{ t: 'اَلْجَوُّ مُمْطِرٌ.', e: '🌧️' }, { t: 'اَلْجَوُّ مُشْمِسٌ.', e: '☀️' }, { t: 'اَلْجَوُّ بَارِدٌ.', e: '❄️' }],
    [{ t: 'اَلطِّفْلُ يَبْكِي.', e: '👶😭' }, { t: 'اَلطِّفْلُ يَضْحَكُ.', e: '👶😄' }, { t: 'اَلطِّفْلُ نَائِمٌ.', e: '👶💤' }],
    [{ t: 'اَلْكَلْبُ يَجْرِي.', e: '🐕💨' }, { t: 'اَلْكَلْبُ يَشْرَبُ.', e: '🐕💧' }, { t: 'اَلْقِطُّ يَجْرِي.', e: '🐈💨' }],
];

function lectureArQ(groupe: (typeof LECTURES_AR)[number], cible: (typeof LECTURES_AR)[number][number]): Question {
    return {
        id: cible.t, type: 'choice',
        prompt: { text: cible.t }, // pas de voix avant : c'est un exercice de lecture
        choices: shuffle(groupe).map((x) => ({ label: x.e, value: x.t })),
        answer: cible.t, choiceClass: 'emojis', afterSay: cible.t,
    };
}

const lectureAr: Activity = {
    id: 'lecture', icon: '🧐', title: 'Je lis, je comprends', native: 'أَقْرَأُ وَأَفْهَمُ',
    instruction: { text: 'اِقْرَأِ الْجُمْلَةَ وَاخْتَرِ الصُّورَةَ', help: 'Lis la phrase et choisis l’image qui va avec : les images se ressemblent !' },
    make: () => sample(LECTURES_AR, 8).map((g) => lectureArQ(g, pick(g))),
    makeFor: (id) => {
        const g = LECTURES_AR.find((x) => x.some((y) => y.t === id));
        return g ? lectureArQ(g, g.find((y) => y.t === id)!) : null;
    },
};

/* =========================================================================
   LE TANWIN ET LA CHADDA
   ========================================================================= */
const TANWINS = [
    { suite: '\u064C', nom: 'le tanwin damma ( ٌ )', son: 'oun' },
    { suite: '\u064D', nom: 'le tanwin kasra ( ٍ )', son: 'in' },
    { suite: '\u064Bا', nom: 'le tanwin fatha ( ً )', son: 'an' },
];
/** Mots avec une chadda ( ّ ) et la lettre qui la porte */
const MOTS_CHADDA = [
    { w: 'قِطٌّ', l: 'ط', e: '🐱' }, { w: 'تُفَّاحَةٌ', l: 'ف', e: '🍎' }, { w: 'سَيَّارَةٌ', l: 'ي', e: '🚗' },
    { w: 'أُمٌّ', l: 'م', e: '👩' }, { w: 'جَدٌّ', l: 'د', e: '👴' }, { w: 'مِقَصٌّ', l: 'ص', e: '✂️' },
    { w: 'سِنٌّ', l: 'ن', e: '🦷' }, { w: 'مُعَلِّمٌ', l: 'ل', e: '🧑‍🏫' }, { w: 'جَدَّةٌ', l: 'د', e: '👵' },
    { w: 'كُرْسِيٌّ', l: 'ي', e: '🪑' },
];

function tanwinQ(id: string): Question | null {
    const [kind, x] = id.split(' : ');
    if (kind === 'tanwin') {
        const L = LETTRES_SON.find((y) => y.l === x[0]);
        const t = L && TANWINS.find((y) => L.l + y.suite === x);
        if (!L || !t) return null;
        return {
            id, type: 'choice', prompt: { emoji: '👂' }, say: x,
            choices: shuffle(TANWINS).map((y) => ({ label: L.l + y.suite })), answer: x,
            choiceClass: 'letters', choiceLang: 'ar',
            reveal: x, explain: `${x} se lit « ${L.t}${t.son} » : c’est ${t.nom}.`, afterSay: x,
        };
    }
    if (kind === 'chadda') {
        const m = MOTS_CHADDA.find((y) => y.w === x);
        if (!m) return null;
        const lettres = [...new Set(lettersOf(m.w).map((y) => y.letter))];
        const set = new Set([m.l, ...sample(lettres.filter((y) => y !== m.l), 3)]);
        while (set.size < 3) set.add(pick(LETTRES).l);
        return {
            id, type: 'choice',
            prompt: { emoji: m.e, text: m.w }, // lecture : pas de voix avant
            choices: shuffle([...set]).map((label) => ({ label })), answer: m.l,
            choiceClass: 'letters', choiceLang: 'ar',
            explain: `Dans ${m.w}, la lettre ${m.l} porte la chadda ( ّ ) : on la prononce deux fois.`, afterSay: m.w,
        };
    }
    return null;
}

const tanwin: Activity = {
    id: 'tanwin', icon: '〰️', title: 'Tanwin et chadda', native: 'التَّنْوِينُ وَالشَّدَّةُ',
    instruction: {
        text: 'اِسْتَمِعْ أَوِ اقْرَأْ، ثُمَّ اخْتَرِ الْجَوَابَ',
        help: 'Tanwin : ٌ = oun, ٍ = in, ًا = an. Chadda ( ّ ) : la lettre se prononce deux fois.',
    },
    make: () => unique(8, (i) => (i < 5
        ? tanwinQ(`tanwin : ${pick(LETTRES_SON).l + pick(TANWINS).suite}`)!
        : tanwinQ(`chadda : ${pick(MOTS_CHADDA).w}`)!)),
    makeFor: tanwinQ,
};

/* =========================================================================
   L'ADJECTIF — قِطٌّ صَغِيرٌ / قِطَّةٌ صَغِيرَةٌ
   ========================================================================= */
const ADJECTIFS = [
    { m: 'صَغِيرٌ', f: 'صَغِيرَةٌ', fr: 'petit', frF: 'petite' },
    { m: 'كَبِيرٌ', f: 'كَبِيرَةٌ', fr: 'grand', frF: 'grande' },
    { m: 'جَمِيلٌ', f: 'جَمِيلَةٌ', fr: 'beau', frF: 'belle' },
];
/** les noms qu'on peut décrire (pas « lait », « raisin »…) */
const NON_DECRITS = ['حَلِيبٌ', 'عِنَبٌ', 'زَيْتُونٌ', 'خُبْزٌ', 'مَوْزٌ', 'نَارٌ', 'ذُرَةٌ'];
const NOMS_ADJ = MOTS.filter((m) => m.g && !NON_DECRITS.includes(m.w));

function adjectifQ(id: string): Question | null {
    const [w, adj] = id.split(' + ');
    const m = NOMS_ADJ.find((x) => x.w === w);
    const a = ADJECTIFS.find((x) => x.m === adj);
    if (!m || !a) return null;
    const bonne = m.g === 'f' ? a.f : a.m;
    const phrase = `${m.g === 'f' ? 'هٰذِهِ' : 'هٰذَا'} ${m.w} ${bonne}`;
    return {
        id, type: 'choice',
        prompt: {
            visual: (
                <div className="hadha">
                    <div className="prompt-emoji">{m.e}</div>
                    <div className="hadha-line ar" dir="rtl">{m.w} <span className="hadha-blank">؟</span></div>
                </div>
            ),
        },
        choices: shuffle([a.m, a.f]).map((label) => ({ label })), answer: bonne, choiceClass: 'calendar', choiceLang: 'ar',
        reveal: phrase,
        explain: m.g === 'f'
            ? `${m.w} est féminin : l’adjectif prend aussi un ة → ${a.f} (${a.frF}).`
            : `${m.w} est masculin : l’adjectif reste masculin → ${a.m} (${a.fr}).`,
        afterSay: phrase,
    };
}

const adjectifs: Activity = {
    id: 'adjectifs', icon: '🧩', title: 'L’adjectif', native: 'النَّعْتُ',
    instruction: {
        text: 'اِخْتَرِ الْكَلِمَةَ الْمُنَاسِبَةَ',
        help: 'Un nom féminin (souvent avec ة) veut un adjectif féminin : قِطٌّ صَغِيرٌ, سَمَكَةٌ صَغِيرَةٌ.',
    },
    // moitié masculins, moitié féminins
    make: () => shuffle([
        ...sample(NOMS_ADJ.filter((m) => m.g === 'm'), 4),
        ...sample(NOMS_ADJ.filter((m) => m.g === 'f'), 4),
    ]).map((m) => adjectifQ(`${m.w} + ${pick(ADJECTIFS).m}`)!),
    makeFor: adjectifQ,
};

/* =========================================================================
   LES CONTRAIRES — كَبِيرٌ ↔ صَغِيرٌ
   ========================================================================= */
const CONTRAIRES: [{ w: string; e: string }, { w: string; e: string }][] = [
    [{ w: 'كَبِيرٌ', e: '🐘' }, { w: 'صَغِيرٌ', e: '🐭' }],
    [{ w: 'طَوِيلٌ', e: '🦒' }, { w: 'قَصِيرٌ', e: '🐧' }],
    [{ w: 'حَارٌّ', e: '🔥' }, { w: 'بَارِدٌ', e: '❄️' }],
    [{ w: 'سَعِيدٌ', e: '😄' }, { w: 'حَزِينٌ', e: '😢' }],
    [{ w: 'سَرِيعٌ', e: '🐆' }, { w: 'بَطِيءٌ', e: '🐢' }],
    [{ w: 'لَيْلٌ', e: '🌙' }, { w: 'نَهَارٌ', e: '☀️' }],
    [{ w: 'مَفْتُوحٌ', e: '📖' }, { w: 'مُغْلَقٌ', e: '📕' }],
    [{ w: 'فَوْقَ', e: '⬆️' }, { w: 'تَحْتَ', e: '⬇️' }],
];
const TOUS_CONTRAIRES = CONTRAIRES.flat();

function contraireQ(w: string): Question | null {
    const paire = CONTRAIRES.find((p) => p.some((x) => x.w === w));
    if (!paire) return null;
    const mot = paire.find((x) => x.w === w)!;
    const contraire = paire.find((x) => x.w !== w)!;
    const autres = sample(TOUS_CONTRAIRES.filter((x) => !paire.includes(x)), 2);
    return {
        id: w, type: 'choice',
        prompt: { emoji: mot.e, text: mot.w }, // lecture : pas de voix avant
        choices: shuffle([contraire, ...autres]).map((x) => ({ label: x.w })), answer: contraire.w,
        choiceClass: 'calendar', choiceLang: 'ar',
        reveal: `${mot.w} ↔ ${contraire.w}`, afterSay: `${mot.w}، ${contraire.w}`,
    };
}

const contraires: Activity = {
    id: 'contraires', icon: '↔️', title: 'Les contraires', native: 'الْأَضْدَادُ',
    instruction: { text: 'اِخْتَرْ عَكْسَ الْكَلِمَةِ', help: 'Choisis le contraire du mot : grand ↔ petit, chaud ↔ froid…' },
    make: () => sample(TOUS_CONTRAIRES, 8).map((x) => contraireQ(x.w)!),
    makeFor: contraireQ,
};

/* =========================================================================
   رَتِّبِ الْكَلِمَاتِ — remettre les mots dans l'ordre pour faire une phrase
   ========================================================================= */
const PHRASES_AR = [
    { e: '🐱', t: 'هٰذَا قِطٌّ صَغِيرٌ.' },
    { e: '👦📖', t: 'اَلْوَلَدُ يَقْرَأُ كِتَابًا.' },
    { e: '👧🥛', t: 'اَلْبِنْتُ تَشْرَبُ الْحَلِيبَ.' },
    { e: '👨🚗', t: 'أَبِي يَسُوقُ السَّيَّارَةَ.' },
    { e: '☀️', t: 'اَلشَّمْسُ فِي السَّمَاءِ.' },
    { e: '🐟', t: 'اَلسَّمَكَةُ فِي الْمَاءِ.' },
    { e: '🐱🛏️', t: 'اَلْقِطُّ عَلَى السَّرِيرِ.' },
    { e: '👦🏫', t: 'ذَهَبَ الْوَلَدُ إِلَى الْمَدْرَسَةِ.' },
    { e: '👩🍲', t: 'أُمِّي تَطْبُخُ الطَّعَامَ.' },
    { e: '🐕🌳', t: 'اَلْكَلْبُ يَجْرِي فِي الْحَدِيقَةِ.' },
    { e: '🍎', t: 'هٰذِهِ تُفَّاحَةٌ حَمْرَاءُ.' },
    { e: '❤️👩', t: 'أَنَا أُحِبُّ أُمِّي.' },
];

function phraseArQ(p: (typeof PHRASES_AR)[number]): Question {
    return {
        id: p.t, type: 'order',
        // rien n'est lu avant : l'enfant lit les mots et construit la phrase (de droite à gauche)
        prompt: { emoji: p.e },
        pieces: p.t.split(' '), sayPieces: false,
        afterSay: p.t,
    };
}

const phrasesAr: Activity = {
    id: 'phrases', icon: '🔀', title: 'Range les mots', native: 'رَتِّبِ الْكَلِمَاتِ',
    instruction: {
        text: 'رَتِّبِ الْكَلِمَاتِ لِتُكَوِّنَ جُمْلَةً',
        help: 'Touche les mots dans l’ordre pour faire une phrase (de droite à gauche).',
    },
    make: () => sample(PHRASES_AR, 6).map(phraseArQ),
    makeFor: (id) => {
        const p = PHRASES_AR.find((x) => x.t === id);
        return p ? phraseArQ(p) : null;
    },
};

/* =========================================================================
   الْمُثَنَّى — le duel : deux choses (وَلَدٌ → وَلَدَانِ، شَجَرَةٌ → شَجَرَتَانِ)
   ========================================================================= */
/** s = singulier, d = duel, faux = une forme fausse mais tentante */
const DUELS = [
    // masculins : on ajoute انِ
    { s: 'وَلَدٌ', d: 'وَلَدَانِ', faux: 'وَلَدَتَانِ', e: '👦' },
    { s: 'قَلَمٌ', d: 'قَلَمَانِ', faux: 'قَلَمَتَانِ', e: '✏️' },
    { s: 'كِتَابٌ', d: 'كِتَابَانِ', faux: 'كِتَابَتَانِ', e: '📖' },
    { s: 'كَلْبٌ', d: 'كَلْبَانِ', faux: 'كَلْبَتَانِ', e: '🐶' },
    { s: 'بَابٌ', d: 'بَابَانِ', faux: 'بَابَتَانِ', e: '🚪' },
    { s: 'جَمَلٌ', d: 'جَمَلَانِ', faux: 'جَمَلَتَانِ', e: '🐪' },
    { s: 'بَيْتٌ', d: 'بَيْتَانِ', faux: 'بَيْتَتَانِ', e: '🏠' },
    { s: 'حِصَانٌ', d: 'حِصَانَانِ', faux: 'حِصَانَتَانِ', e: '🐴' },
    // féminins : le ة devient ت, puis on ajoute انِ
    { s: 'بِنْتٌ', d: 'بِنْتَانِ', faux: 'بِنْتَتَانِ', e: '👧' },
    { s: 'شَجَرَةٌ', d: 'شَجَرَتَانِ', faux: 'شَجَرَةَانِ', e: '🌳' },
    { s: 'وَرْدَةٌ', d: 'وَرْدَتَانِ', faux: 'وَرْدَةَانِ', e: '🌹' },
    { s: 'سَمَكَةٌ', d: 'سَمَكَتَانِ', faux: 'سَمَكَةَانِ', e: '🐟' },
    { s: 'تُفَّاحَةٌ', d: 'تُفَّاحَتَانِ', faux: 'تُفَّاحَةَانِ', e: '🍎' },
    { s: 'سَيَّارَةٌ', d: 'سَيَّارَتَانِ', faux: 'سَيَّارَةَانِ', e: '🚗' },
    { s: 'كُرَةٌ', d: 'كُرَتَانِ', faux: 'كُرَةَانِ', e: '⚽' },
    { s: 'بَقَرَةٌ', d: 'بَقَرَتَانِ', faux: 'بَقَرَةَانِ', e: '🐮' },
];

function duelQ(x: (typeof DUELS)[number]): Question {
    const avecTa = x.s.includes('ة');
    return {
        id: x.s, type: 'choice',
        prompt: {
            visual: (
                <div className="hadha">
                    <div className="prompt-emoji">{x.e}{x.e}</div>
                    <div className="hadha-line ar" dir="rtl">{x.s} + {x.s} = <span className="hadha-blank">؟</span></div>
                </div>
            ),
        },
        // pièges : la mauvaise terminaison, et le mot resté au singulier
        choices: shuffle([x.d, x.faux, x.s]).map((label) => ({ label })), answer: x.d,
        choiceClass: 'calendar', choiceLang: 'ar',
        reveal: `${x.e}${x.e} ${x.d}`,
        explain: avecTa
            ? 'Le mot finit par ة : le ة devient ت, puis on ajoute انِ.'
            : 'Pour dire « deux », on ajoute انِ à la fin du mot.',
        afterSay: x.d,
    };
}

const duel: Activity = {
    id: 'duel', icon: '✌️', title: 'Le duel (deux)', native: 'الْمُثَنَّى',
    instruction: {
        text: 'اِخْتَرِ الْمُثَنَّى',
        help: 'Pour dire « deux », on ajoute انِ à la fin du mot. Si le mot finit par ة, le ة devient ت.',
    },
    // 4 masculins et 4 féminins
    make: () => shuffle([
        ...sample(DUELS.filter((x) => !x.s.includes('ة') && x.s !== 'بِنْتٌ'), 4),
        ...sample(DUELS.filter((x) => x.s.includes('ة') || x.s === 'بِنْتٌ'), 4),
    ]).map(duelQ),
    makeFor: (id) => {
        const x = DUELS.find((y) => y.s === id);
        return x ? duelQ(x) : null;
    },
};

/* ---------- الْأَيَّامُ وَالشُّهُورُ — jours, mois, hier / aujourd'hui / demain ---------- */
// Noms écrits « à la pause » (sans voyelle de cas à la fin) pour pouvoir les placer dans toutes les phrases.
// Mois : noms en usage au Maroc.
const taqwim = calendarActivities({
    days: ['الِاثْنَيْن', 'الثُّلَاثَاء', 'الْأَرْبِعَاء', 'الْخَمِيس', 'الْجُمُعَة', 'السَّبْت', 'الْأَحَد'],
    months: ['يَنَايِر', 'فَبْرَايِر', 'مَارِس', 'أَبْرِيل', 'مَاي', 'يُونْيُو', 'يُولْيُوز', 'غُشْت', 'شُتَنْبِر', 'أُكْتُوبَر', 'نُونْبِر', 'دُجَنْبِر'],
    yesterday: 'أَمْسِ', today: 'الْيَوْمَ', tomorrow: 'غَدًا',
    daysActivity: {
        title: 'Les jours de la semaine', native: 'أَيَّامُ الْأُسْبُوعِ',
        instruction: { text: 'اِخْتَرِ الْجَوَابَ الصَّحِيحَ', help: 'Choisis la bonne réponse : les jours de la semaine en arabe.' },
    },
    monthsActivity: {
        title: 'Les mois de l’année', native: 'شُهُورُ السَّنَةِ',
        instruction: { text: 'اِخْتَرِ الْجَوَابَ الصَّحِيحَ', help: 'Choisis la bonne réponse : les mois de l’année en arabe.' },
    },
    timeActivity: {
        title: 'Hier, aujourd’hui, demain', native: 'أَمْسِ، الْيَوْمَ، غَدًا',
        instruction: {
            text: 'أَمْسِ قَبْلَ الْيَوْمِ، وَغَدًا بَعْدَ الْيَوْمِ',
            help: 'Hier (أَمْسِ) est avant aujourd’hui (الْيَوْمَ), demain (غَدًا) est après.',
        },
    },
    order: (k) => (k === 'day' ? 'رَتِّبْ أَيَّامَ الْأُسْبُوعِ' : 'رَتِّبْ شُهُورَ السَّنَةِ'),
    after: (k, x) => (k === 'day' ? `مَا الْيَوْمُ الَّذِي يَأْتِي بَعْدَ ${x}؟` : `مَا الشَّهْرُ الَّذِي يَأْتِي بَعْدَ ${x}؟`),
    before: (k, x) => (k === 'day' ? `مَا الْيَوْمُ الَّذِي يَأْتِي قَبْلَ ${x}؟` : `مَا الشَّهْرُ الَّذِي يَأْتِي قَبْلَ ${x}؟`),
    askTomorrow: (d) => `الْيَوْمُ هُوَ ${d}. غَدًا سَيَكُونُ...؟`,
    askYesterday: (d) => `الْيَوْمُ هُوَ ${d}. أَمْسِ كَانَ...؟`,
    askTodayFromYesterday: (d) => `أَمْسِ كَانَ ${d}. الْيَوْمُ هُوَ...؟`,
    askTodayFromTomorrow: (d) => `غَدًا سَيَكُونُ ${d}. الْيَوْمُ هُوَ...؟`,
    whichWord: 'مَاذَا نُسَمِّي هٰذَا الْيَوْمَ؟',
    realToday: 'أَيُّ يَوْمٍ نَحْنُ الْيَوْمَ؟',
}, 'ar-SA');

export const arabe: Subject = {
    id: 'arabe', name: 'Arabe', native: 'الْعَرَبِيَّةُ', icon: '📗', color: '#16A34A', lang: 'ar-SA',
    activities: [lettres, formes, voyelles, tanwin, consignes, vocabulaire, ...themesAr, hadha, adjectifs, duel, contraires, syllabes, phrasesAr, dictee, lectureAr, nombres, ...taqwim],
};
