/* Catalogue des matières (l'ordre ici = l'ordre sur l'écran d'accueil) */
import { shuffle } from '@/lib/core';
import { CORAN as CORAN_INFO, SOURATES } from './coran';
import { coranQuiz } from './coranQuiz';
import type { Activity, Question, Subject } from '@/lib/types';
import { anglais } from './anglais';
import { arabe } from './arabe';
import { francais } from './francais';
import { maths } from './maths';

export const SUBJECTS: Subject[] = [francais, arabe, anglais, maths];

/* ---------- Le défi du jour : 2 questions de chaque matière ---------- */
/** Habille une question pour le défi : identifiant « matière/exercice|élément », langue et consigne d'origine */
function pourDefi(subject: Subject, activity: Activity, q: Question): Question {
    return {
        ...q,
        id: `${subject.id}/${activity.id}|${q.id}`,
        lang: q.lang ?? subject.lang,
        intro: { text: activity.instruction.text, lang: activity.instruction.lang ?? subject.lang, label: `${subject.icon} ${activity.title}` },
    };
}

const defiActivity: Activity = {
    id: 'jour', icon: '⭐', title: 'Le défi du jour', subtitle: '2 questions par matière',
    instruction: { text: 'Le défi du jour ! Deux questions de chaque matière.', lang: 'fr-FR' },
    make: () => {
        const questions = SUBJECTS.flatMap((s) =>
            shuffle(s.activities).slice(0, 2).map((a) => pourDefi(s, a, shuffle(a.make())[0])),
        );
        return shuffle(questions);
    },
    makeFor: (id) => {
        const bar = id.indexOf('|');
        const [s, a] = id.slice(0, bar).split('/');
        const subject = SUBJECTS.find((x) => x.id === s);
        const activity = subject?.activities.find((x) => x.id === a);
        const q = activity?.makeFor?.(id.slice(bar + 1));
        return subject && activity && q ? pourDefi(subject, activity, q) : null;
    },
};

export const DEFI: Subject = {
    id: 'defi', name: 'Défi du jour', icon: '⭐', color: '#8B5CF6', lang: 'fr-FR',
    activities: [defiActivity],
};

/** Le Coran n'a pas d'exercices : chaque sourate est une « activité » pour le suivi des écoutes */
const CORAN_SUBJECT: Subject = {
    ...CORAN_INFO, lang: 'ar-SA',
    activities: [
        ...SOURATES.map((s): Activity => ({
            id: s.id, icon: '🎧', title: `${s.latin} (${s.nom})`,
            instruction: { text: '' }, make: () => [],
        })),
        coranQuiz,
    ],
};

/** Cherche une matière (le défi et le Coran compris) */
export const findSubject = (id: string) =>
    SUBJECTS.find((s) => s.id === id) ?? (id === DEFI.id ? DEFI : id === CORAN_SUBJECT.id ? CORAN_SUBJECT : undefined);

/** 'arabe/lettres' → { subject, activity } */
export function describe(key: string) {
    const [s, a] = key.split('/');
    const subject = findSubject(s);
    return { subject, activity: subject?.activities.find((x) => x.id === a) };
}

/** Un élément du défi (« francais/sons|ou : loup ») renvoie à son exercice d'origine */
export function resolveItem(key: string, item: string): { key: string; item: string } {
    if (key !== `${DEFI.id}/jour` || !item.includes('|')) return { key, item };
    const bar = item.indexOf('|');
    return { key: item.slice(0, bar), item: item.slice(bar + 1) };
}
