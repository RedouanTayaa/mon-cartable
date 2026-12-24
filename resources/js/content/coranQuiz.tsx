/* Coran : quiz « Quelle sourate ? » — écouter un extrait, retrouver la sourate */
import AudioExcerpt from '@/components/AudioExcerpt';
import { sample, shuffle } from '@/lib/core';
import type { Activity, Question } from '@/lib/types';
import { EXTRAIT_DEBUT, EXTRAIT_SECONDES, findSourate, SOURATES } from './coran';

function quizQ(id: string): Question | null {
    const s = findSourate(id);
    if (!s) return null;
    const autres = sample(SOURATES.filter((x) => x !== s), 2);
    return {
        id, type: 'choice',
        prompt: { visual: <AudioExcerpt video={s.video} start={s.extrait ?? EXTRAIT_DEBUT} seconds={EXTRAIT_SECONDES} /> },
        choices: shuffle([s, ...autres]).map((x) => ({ label: x.nom, value: x.id })), answer: s.id,
        choiceClass: 'sentences', choiceLang: 'ar',
        reveal: s.nom, afterSay: s.nom,
    };
}

export const coranQuiz: Activity = {
    id: 'quiz', icon: '🎧', title: 'Quelle sourate ?', native: 'أَيُّ سُورَةٍ؟',
    instruction: {
        text: 'اِسْتَمِعْ وَاخْتَرِ السُّورَةَ',
        help: 'Écoute l’extrait (bouton 🎧), puis touche le nom de la sourate.',
        lang: 'ar-SA',
    },
    make: () => sample(SOURATES, 6).map((s) => quizQ(s.id)!),
    makeFor: quizQ,
};
