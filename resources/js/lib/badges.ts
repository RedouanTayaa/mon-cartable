/*
 * Les badges à collectionner. Chacun dit comment l'obtenir et où en est l'enfant.
 * Pour en ajouter un : une ligne de plus dans BADGES.
 */
import { SUBJECTS } from '@/content';
import { SOURATES } from '@/content/coran';
import type { BestStars, ProfileStats } from './types';

export interface Badge {
    id: string;
    icon: string;
    title: string;
    how: string;
    /** [où en est l'enfant, objectif] */
    progress: (s: ProfileStats, best: BestStars) => [number, number];
}

const SOURATE_IDS = SOURATES.map((s) => s.id);
/** Exercices à 3 étoiles (les écoutes de sourates ne comptent pas : elles valent toujours 3 étoiles) */
const threeStars = (best: BestStars, subject?: string) =>
    Object.entries(best).filter(([k, v]) => {
        const [s, a] = k.split('/');
        if (s === 'coran' && SOURATE_IDS.includes(a)) return false;
        return v === 3 && (!subject || s === subject);
    }).length;

const subjectBadges: Badge[] = SUBJECTS.map((s) => ({
    id: `as-${s.id}`, icon: s.icon, title: `As ${s.id === 'anglais' || s.id === 'arabe' ? 'de l’' : s.id === 'maths' ? 'des ' : 'du '}${s.name.toLowerCase()}`,
    how: `3 étoiles dans 5 exercices ${/^[aeiou]/i.test(s.name) ? 'd’' : 'de '}${s.name.toLowerCase()}`,
    progress: (_st, best) => [threeStars(best, s.id), 5],
}));

export const BADGES: Badge[] = [
    { id: 'premier-pas', icon: '🌱', title: 'Premier pas', how: 'Finir un exercice', progress: (s) => [s.plays, 1] },
    { id: 'bon-eleve', icon: '📚', title: 'Bon élève', how: 'Finir 10 exercices', progress: (s) => [s.plays, 10] },
    { id: 'champion', icon: '🏆', title: 'Champion', how: 'Finir 50 exercices', progress: (s) => [s.plays, 50] },
    { id: 'super-champion', icon: '👑', title: 'Super champion', how: 'Finir 100 exercices', progress: (s) => [s.plays, 100] },
    { id: 'parfait', icon: '⭐', title: 'Parfait', how: 'Gagner 3 étoiles à un exercice', progress: (_s, b) => [threeStars(b), 1] },
    { id: 'etoiles-10', icon: '🌟', title: 'Pluie d’étoiles', how: '3 étoiles dans 10 exercices', progress: (_s, b) => [threeStars(b), 10] },
    ...subjectBadges,
    { id: 'premier-defi', icon: '🎯', title: 'Premier défi', how: 'Faire le défi du jour', progress: (s) => [Math.min(s.defiBestStreak, 1), 1] },
    { id: 'serie-3', icon: '🔥', title: '3 jours de suite', how: 'Faire le défi 3 jours de suite', progress: (s) => [s.defiBestStreak, 3] },
    { id: 'serie-7', icon: '🚀', title: 'Une semaine entière', how: 'Faire le défi 7 jours de suite', progress: (s) => [s.defiBestStreak, 7] },
    { id: 'jours-10', icon: '📅', title: 'Toujours là', how: 'S’entraîner 10 jours différents', progress: (s) => [s.activeDays, 10] },
    { id: 'premiere-sourate', icon: '📖', title: 'Première sourate', how: 'Écouter une sourate jusqu’au bout', progress: (s) => [s.coranHeard.length, 1] },
    { id: 'toutes-sourates', icon: '🕌', title: 'Toutes les sourates', how: `Écouter les ${SOURATES.length} sourates`, progress: (s) => [s.coranHeard.filter((x) => SOURATE_IDS.includes(x)).length, SOURATES.length] },
];

export function earnedBadges(stats: ProfileStats, best: BestStars) {
    return BADGES.map((b) => {
        const [now, goal] = b.progress(stats, best);
        return { ...b, now: Math.min(now, goal), goal, earned: now >= goal };
    });
}
