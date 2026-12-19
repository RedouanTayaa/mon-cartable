/*
 * Révision : on glisse dans la partie les éléments que l'enfant a ratés
 * (fournis par le serveur, du plus important au moins important).
 */
import type { Activity, Question } from './types';
import { rand } from './core';

/** Part maximale de la partie consacrée aux révisions */
export const REVIEW_SHARE = 0.4;

export function buildRun(activity: Activity, review: readonly string[]): Question[] {
    const base = activity.make();
    if (!activity.makeFor || review.length === 0) return base;

    const slots = Math.max(1, Math.round(base.length * REVIEW_SHARE));
    const reviewQs: Question[] = [];
    for (const id of review) {
        if (reviewQs.length >= slots) break;
        const q = activity.makeFor(id);
        if (q && !reviewQs.some((r) => r.id === q.id)) reviewQs.push({ ...q, review: true });
    }
    if (reviewQs.length === 0) return base;

    // On garde les autres questions dans leur ordre (du plus facile au plus dur en maths)…
    const ids = new Set(reviewQs.map((q) => q.id));
    const run = base.filter((q) => !ids.has(q.id)).slice(0, base.length - reviewQs.length);
    // …et on insère les révisions à des places au hasard
    for (const q of reviewQs) run.splice(rand(0, run.length), 0, q);
    return run;
}
