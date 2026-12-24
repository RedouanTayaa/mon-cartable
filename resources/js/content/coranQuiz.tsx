/* Coran : quiz « Quelle sourate ? » — écouter un verset, retrouver la sourate */
import AyahAudio from '@/components/AyahAudio';
import { rand, sample, shuffle } from '@/lib/core';
import type { Activity, Question } from '@/lib/types';
import { findSourate, SOURATES, type Sourate } from './coran';

/** Le verset le plus facile à reconnaître : le 1er (le 2e pour Al-Fâtiha, dont le 1er est la basmala) */
const premierVerset = (s: Sourate) => (s.numero === 1 ? 2 : 1);

function quizQ(id: string): Question | null {
    // « asr:2 » = sourate Al-ʿAsr, verset 2 (« asr » seul : ancien format, premier verset)
    const [sid, v] = id.split(':');
    const s = findSourate(sid);
    if (!s) return null;
    const verset = v ? Number(v) : premierVerset(s);
    if (!(verset >= 1 && verset <= s.versets) || (s.numero === 1 && verset === 1)) return null;
    const autres = sample(SOURATES.filter((x) => x !== s), 2);
    return {
        id: `${s.id}:${verset}`, type: 'choice',
        prompt: { visual: <AyahAudio sourate={s.numero} verset={verset} /> },
        choices: shuffle([s, ...autres]).map((x) => ({ label: x.nom, value: x.id })), answer: s.id,
        choiceClass: 'sentences', choiceLang: 'ar',
        reveal: s.nom, explain: `C’était le verset ${verset} de la sourate ${s.latin}.`, afterSay: s.nom,
    };
}

export const coranQuiz: Activity = {
    id: 'quiz', icon: '🎧', title: 'Quelle sourate ?', native: 'أَيُّ سُورَةٍ؟',
    instruction: {
        text: 'اِسْتَمِعْ وَاخْتَرِ السُّورَةَ',
        help: 'Écoute le verset (bouton 🎧), puis touche le nom de sa sourate.',
        lang: 'ar-SA',
    },
    // d'abord le premier verset (le plus connu), puis un verset au hasard
    make: () => sample(SOURATES, 6).map((s, i) =>
        quizQ(`${s.id}:${i < 3 ? premierVerset(s) : rand(premierVerset(s), s.versets)}`)!),
    makeFor: quizQ,
};
