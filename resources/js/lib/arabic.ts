/*
 * Formes des lettres arabes dans un mot.
 *
 * Une lettre s'écrit différemment selon sa place (isolée, début, milieu, fin).
 * Quand on découpe un mot en syllabes, chaque morceau affiché seul perd ses liaisons :
 * on les rétablit avec le trait de liaison « ـ » (tatwil), comme dans les manuels :
 *     قَلَمٌ  →  قَـ  ـلَـ  ـمٌ        كِتَابٌ  →  كِـ  ـتَا  بٌ
 */

const TATWEEL = 'ـ';

/** Lettres qui ne s'attachent jamais à la lettre suivante */
const NO_JOIN_AFTER = new Set(['ا', 'أ', 'إ', 'آ', 'ٱ', 'د', 'ذ', 'ر', 'ز', 'و', 'ؤ', 'ة', 'ء']);
/** Lettres qui ne s'attachent pas non plus à la lettre précédente */
const NO_JOIN_BEFORE = new Set(['ء']);

/** Voyelles et signes posés sur les lettres (fatha, kasra, damma, tanwin, sukun, shadda…) */
const isMark = (ch: string) => /[ً-ٰٟۖ-ۭ]/.test(ch);

function letters(piece: string): string[] {
    return [...piece].filter((ch) => !isMark(ch) && ch !== TATWEEL);
}

const joinsAfter = (letter?: string) => !!letter && !NO_JOIN_AFTER.has(letter);
const joinsBefore = (letter?: string) => !!letter && !NO_JOIN_BEFORE.has(letter);

/** Les deux morceaux se touchent-ils dans le mot ? */
function linked(left: string, right: string) {
    return joinsAfter(letters(left).at(-1)) && joinsBefore(letters(right)[0]);
}

/**
 * Ajoute « ـ » là où une syllabe est attachée à sa voisine, pour qu'elle
 * s'affiche avec la forme qu'elle a vraiment dans le mot.
 */
export function inWordForms(pieces: readonly string[]): string[] {
    return pieces.map((p, i) => {
        const before = i > 0 && linked(pieces[i - 1], p) ? TATWEEL : '';
        const after = i < pieces.length - 1 && linked(p, pieces[i + 1]) ? TATWEEL : '';
        return before + p + after;
    });
}

/* ---------- Forme de chaque lettre dans un mot ---------- */

export type LetterForm = 'isolated' | 'initial' | 'medial' | 'final';

export interface LetterInWord {
    letter: string;
    /** place dans la suite des lettres (sans les voyelles) */
    index: number;
    form: LetterForm;
    /** attachée à la lettre d'avant / d'après */
    joinPrev: boolean;
    joinNext: boolean;
}

/** كِتَابٌ → ك (début), ت (milieu), ا (fin), ب (isolée) */
export function lettersOf(word: string): LetterInWord[] {
    const ls = letters(word);
    return ls.map((letter, index) => {
        const joinPrev = index > 0 && joinsAfter(ls[index - 1]) && joinsBefore(letter);
        const joinNext = index < ls.length - 1 && joinsAfter(letter) && joinsBefore(ls[index + 1]);
        const form: LetterForm = joinPrev && joinNext ? 'medial' : joinPrev ? 'final' : joinNext ? 'initial' : 'isolated';
        return { letter, index, form, joinPrev, joinNext };
    });
}

/** ب + 'medial' → « ـبـ » */
export function writeForm(letter: string, form: LetterForm): string {
    if (form === 'initial') return letter + TATWEEL;
    if (form === 'medial') return TATWEEL + letter + TATWEEL;
    if (form === 'final') return TATWEEL + letter;
    return letter;
}

/** Formes qui existent pour cette lettre (ا, د, ر, و… n'en ont que deux) */
export function possibleForms(letter: string): LetterForm[] {
    if (NO_JOIN_BEFORE.has(letter)) return ['isolated'];
    return NO_JOIN_AFTER.has(letter) ? ['isolated', 'final'] : ['isolated', 'initial', 'medial', 'final'];
}

/** La lettre ne s'attache jamais à la suivante (ا د ذ ر ز و…) */
export const neverJoinsNext = (letter: string) => NO_JOIN_AFTER.has(letter);
