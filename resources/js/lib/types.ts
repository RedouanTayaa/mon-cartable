import type { ReactElement, ReactNode } from 'react';

/** Code de langue pour la voix : 'fr-FR', 'ar-SA', 'en-GB'… */
export type Lang = string;

/** Ce qui est affiché en haut de la question */
export interface Prompt {
    emoji?: string;
    text?: string;
    visual?: ReactNode;
    lang?: Lang;
}

interface BaseQuestion {
    /** Identifiant de l'élément travaillé (lettre, syllabe, calcul…) : sert au suivi des difficultés */
    id: string;
    /** Langue de la question quand elle diffère de la matière (défi du jour) */
    lang?: Lang;
    /** Consigne propre à la question, lue avant elle (défi du jour) */
    intro?: { text: string; lang?: Lang; label?: string };
    prompt?: Prompt;
    /** Texte lu à voix haute (bouton 🔊) */
    say?: string;
    sayLang?: Lang;
    /** false : pas de lecture automatique (exercices de lecture) */
    autoSay?: boolean;
    /** Texte affiché une fois la bonne réponse trouvée */
    reveal?: string;
    /** Explication affichée (et lue) après la bonne réponse */
    explain?: string;
    /** Texte lu après la bonne réponse (sinon : un encouragement) */
    afterSay?: string;
    /** Question reposée parce qu'elle avait été ratée */
    review?: boolean;
}

export type ChoiceValue = string | number | boolean;

export interface ChoiceQuestion extends BaseQuestion {
    type: 'choice';
    /** label : texte, nombre ou petit dessin (dans ce cas, `value` est obligatoire) */
    choices: { label: string | number | ReactElement; value?: ChoiceValue }[];
    answer: ChoiceValue;
    choiceClass?: 'emojis' | 'syllables' | 'words' | 'numbers' | 'yesno' | 'letters' | 'calendar' | 'scenes' | 'sentences' | 'phrase-mots';
    choiceLang?: Lang;
}

export interface OrderQuestion extends BaseQuestion {
    type: 'order';
    /** Morceaux dans le bon ordre */
    pieces: string[];
    /** Comment afficher chaque morceau (arabe : forme qu'il a dans le mot, ex. « قَـ ») */
    display?: string[];
    /** false : ne pas lire le morceau quand l'enfant le touche */
    sayPieces?: boolean;
    /** Mot entier affiché à la fin (arabe : écriture attachée) */
    joined?: string;
}

export interface TensQuestion extends BaseQuestion {
    type: 'tens';
    target: number;
    /** ajoute la colonne des centaines (nombres de 100 à 999) */
    hundreds?: boolean;
}

/** Écrire un nombre comme une somme : 34 = 10 + 10 + 10 + 4 */
export interface ComposeQuestion extends BaseQuestion {
    type: 'compose';
    target: number;
    /** nombres proposés comme morceaux */
    parts: number[];
    /** nombre exact de morceaux attendu (ex : 2 pour « 7 = ? + ? ») */
    count?: number;
}

/** Payer un prix exact avec les billets et pièces d'un porte-monnaie */
export interface PayQuestion extends BaseQuestion {
    type: 'pay';
    /** contenu du porte-monnaie, en euros (1, 2, 5, 10, 20, 50) */
    wallet: number[];
    price: number;
}

/** Écrire la réponse au clavier (dictée) */
export interface WriteQuestion extends BaseQuestion {
    type: 'write';
    answer: string;
    /** autres écritures acceptées */
    accept?: string[];
}

export type Question = ChoiceQuestion | OrderQuestion | TensQuestion | ComposeQuestion | PayQuestion | WriteQuestion;

export interface Activity {
    id: string;
    icon: string;
    title: string;
    subtitle?: string;
    /** Titre dans la langue de la matière (arabe) */
    native?: string;
    instruction: { text: string; help?: string; lang?: Lang };
    /** Fabrique une nouvelle série de questions (tirée au hasard à chaque partie) */
    make: () => Question[];
    /** Recrée la question d'un élément précis (pour revoir ce qui a été raté) */
    makeFor?: (id: string) => Question | null;
}

export interface Subject {
    id: string;
    name: string;
    native?: string;
    icon: string;
    color: string;
    lang: Lang;
    activities: Activity[];
}

export interface Profile {
    id: number;
    name: string;
    avatar: string;
    color: string;
}

/** Meilleures étoiles : { 'arabe/lettres': 3 } */
export type BestStars = Record<string, number>;

/** Chiffres calculés par le serveur pour les badges (app/Support/ProfileStats.php) */
export interface ProfileStats {
    plays: number;
    activeDays: number;
    defiStreak: number;
    defiBestStreak: number;
    coranHeard: string[];
}
