/*
 * CORAN — les sourates à écouter (vidéos de la chaîne YouTube Dawood Kids TV).
 * Pour ajouter une sourate : une ligne de plus, avec l'identifiant de la vidéo
 * (la partie après « watch?v= » dans le lien YouTube).
 */
export interface Sourate {
    /** identifiant dans l'adresse et dans le suivi */
    id: string;
    /** numéro de la sourate dans le Coran */
    numero: number;
    /** nom en arabe, tel qu'il s'affiche */
    nom: string;
    /** nom en lettres latines (pour le parent) */
    latin: string;
    /** identifiant de la vidéo YouTube */
    video: string;
    /** quiz « Quelle sourate ? » : à quelle seconde commence l'extrait (par défaut 40 s, après le générique) */
    extrait?: number;
}

/** Durée de l'extrait du quiz, en secondes */
export const EXTRAIT_SECONDES = 12;
export const EXTRAIT_DEBUT = 40;

export const SOURATES: Sourate[] = [
    { id: 'fatiha', numero: 1, nom: 'سُورَةُ الْفَاتِحَةِ', latin: 'Al-Fâtiha', video: 'Uufkkk6D2lk' },
    { id: 'nas', numero: 114, nom: 'سُورَةُ النَّاسِ', latin: 'An-Nâs', video: 'jggjZMf3PNc' },
    { id: 'falaq', numero: 113, nom: 'سُورَةُ الْفَلَقِ', latin: 'Al-Falaq', video: 'kVoDlXwPMqc' },
    { id: 'ikhlas', numero: 112, nom: 'سُورَةُ الْإِخْلَاصِ', latin: 'Al-Ikhlâs', video: 'OquUdWeXbVc' },
    { id: 'kawthar', numero: 108, nom: 'سُورَةُ الْكَوْثَرِ', latin: 'Al-Kawthar', video: '-YUIJVfwUN0' },
    { id: 'quraych', numero: 106, nom: 'سُورَةُ قُرَيْشٍ', latin: 'Quraych', video: 'NpUIqwJuMKg' },
    { id: 'fil', numero: 105, nom: 'سُورَةُ الْفِيلِ', latin: 'Al-Fîl', video: 'qjXjNwgFohA' },
    // série « Dawood Teaches Me » : générique plus long → extrait du quiz à 5 minutes
    { id: 'asr', numero: 103, nom: 'سُورَةُ الْعَصْرِ', latin: 'Al-ʿAsr', video: '3Yxkk01x2Qc', extrait: 300 },
    { id: 'tin', numero: 95, nom: 'سُورَةُ التِّينِ', latin: 'At-Tîn', video: 'M7dCUgrZRL4' },
];

export const CORAN = { id: 'coran', name: 'Coran', native: 'الْقُرْآنُ الْكَرِيمُ', icon: '📖', color: '#0F766E' };

export const findSourate = (id: string) => SOURATES.find((s) => s.id === id);
