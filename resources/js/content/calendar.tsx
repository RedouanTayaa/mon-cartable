/*
 * CALENDRIER — exercices communs aux 3 langues :
 *   - les jours de la semaine
 *   - les mois de l'année
 *   - hier, aujourd'hui, demain
 * Chaque langue fournit ses mots et ses phrases (voir francais.tsx, anglais.ts, arabe.tsx).
 */
import { dirOf, langClass, rand, sample, shuffle, unique } from '@/lib/core';
import type { Activity, Question } from '@/lib/types';

type Kind = 'day' | 'month';

interface ActivityText {
    title: string;
    native?: string;
    subtitle?: string;
    instruction: { text: string; help?: string };
}

export interface CalendarTexts {
    /** du lundi au dimanche */
    days: string[];
    /** de janvier à décembre */
    months: string[];
    yesterday: string;
    today: string;
    tomorrow: string;
    daysActivity: ActivityText;
    monthsActivity: ActivityText;
    timeActivity: ActivityText;
    /** « Range les jours dans l'ordre. » */
    order: (kind: Kind) => string;
    /** « Quel jour vient après mardi ? » */
    after: (kind: Kind, x: string) => string;
    before: (kind: Kind, x: string) => string;
    /** « Aujourd'hui, c'est mardi. Demain, ce sera… ? » */
    askTomorrow: (today: string) => string;
    askYesterday: (today: string) => string;
    /** « Hier, c'était lundi. Aujourd'hui, c'est… ? » */
    askTodayFromYesterday: (yesterday: string) => string;
    askTodayFromTomorrow: (tomorrow: string) => string;
    /** « Comment s'appelle ce jour ? » */
    whichWord: string;
    /** « Et en vrai, quel jour sommes-nous aujourd'hui ? » */
    realToday: string;
}

/** Jour de la semaine du vrai calendrier (0 = lundi) */
const realDayIndex = () => (new Date().getDay() + 6) % 7;

export function calendarActivities(t: CalendarTexts, lang: string): Activity[] {
    const lists: Record<Kind, string[]> = { day: t.days, month: t.months };
    const at = (kind: Kind, i: number) => {
        const list = lists[kind];
        return list[((i % list.length) + list.length) % list.length];
    };
    const indexOf = (kind: Kind, name: string) => lists[kind].indexOf(name);
    const arrow = dirOf(lang) === 'rtl' ? ' ← ' : ' → ';

    /** 4 propositions : la bonne, ses voisines (pièges) et une au hasard */
    function nameChoices(kind: Kind, answer: number) {
        const set = new Set([at(kind, answer), at(kind, answer - 1), at(kind, answer + 1)]);
        for (const n of shuffle(lists[kind])) {
            if (set.size >= 4) break;
            set.add(n);
        }
        return shuffle([...set]).slice(0, 4).map((label) => ({ label }));
    }

    const question = (text: string) => <div className={`cal-question ${langClass(lang)}`} dir={dirOf(lang)}>{text}</div>;

    /* ---------- après / avant / ranger ---------- */
    function afterQ(kind: Kind, i: number): Question {
        const x = at(kind, i);
        const y = at(kind, i + 1);
        const text = t.after(kind, x);
        return {
            id: `après : ${x}`, type: 'choice',
            prompt: { visual: question(text) }, say: text,
            choices: nameChoices(kind, i + 1), answer: y, choiceClass: 'calendar',
            reveal: x + arrow + y, afterSay: y,
        };
    }

    function beforeQ(kind: Kind, i: number): Question {
        const x = at(kind, i);
        const y = at(kind, i - 1);
        const text = t.before(kind, x);
        return {
            id: `avant : ${x}`, type: 'choice',
            prompt: { visual: question(text) }, say: text,
            choices: nameChoices(kind, i - 1), answer: y, choiceClass: 'calendar',
            reveal: y + arrow + x, afterSay: y,
        };
    }

    function orderQ(kind: Kind, start: number): Question {
        const count = kind === 'day' ? 5 : 4;
        const pieces = Array.from({ length: count }, (_, k) => at(kind, start + k));
        const text = t.order(kind);
        return {
            id: `ordre : ${pieces[0]}`, type: 'order',
            prompt: { emoji: '📅', visual: question(text) }, say: text,
            pieces, sayPieces: false,
            afterSay: pieces.join(', '),
        };
    }

    function sequenceActivity(kind: Kind, text: ActivityText, icon: string, id: string): Activity {
        const n = lists[kind].length;
        return {
            id, icon, ...text,
            make: () => unique(8, (q) => {
                const i = rand(0, n - 1);
                if (q < 3) return afterQ(kind, i);
                if (q < 6) return beforeQ(kind, i);
                return orderQ(kind, i);
            }),
            makeFor: (qid) => {
                const [what, name] = qid.split(' : ');
                const i = indexOf(kind, name);
                if (i < 0) return null;
                if (what === 'après') return afterQ(kind, i);
                if (what === 'avant') return beforeQ(kind, i);
                if (what === 'ordre') return orderQ(kind, i);
                return null;
            },
        };
    }

    /* ---------- hier, aujourd'hui, demain ---------- */
    interface Cell { label: string; value: string; target?: boolean }

    /** Frise de 3 cases : hier | aujourd'hui | demain (de droite à gauche en arabe) */
    function Timeline({ cells }: { cells: Cell[] }) {
        return (
            <div className="timeline" dir={dirOf(lang)}>
                {cells.map((c, k) => (
                    <div key={k} className={`tl-cell ${k === 1 ? 'today' : ''} ${c.target ? 'target' : ''}`}>
                        <div className={`tl-label ${langClass(lang)}`}>{c.label}</div>
                        <div className={`tl-value ${langClass(lang)}`}>{c.value}</div>
                    </div>
                ))}
            </div>
        );
    }

    const labels = [t.yesterday, t.today, t.tomorrow];

    /** Une case à trouver (`ask`), une case connue (`known`), la 3e reste vide */
    function timelineQ(id: string, text: string, todayIndex: number, known: number, ask: number): Question {
        const answer = at('day', todayIndex + ask - 1);
        const cells: Cell[] = [0, 1, 2].map((k) => ({
            label: labels[k],
            value: k === ask ? '?' : k === known ? at('day', todayIndex + k - 1) : '',
            target: k === ask,
        }));
        return {
            id, type: 'choice',
            prompt: { visual: <>{<Timeline cells={cells} />}{question(text)}</> }, say: text,
            choices: nameChoices('day', todayIndex + ask - 1), answer, choiceClass: 'calendar',
            reveal: answer, afterSay: answer,
        };
    }

    const timeBuilders: Record<string, (d: number) => Question> = {
        demain: (d) => timelineQ(`demain : ${at('day', d)}`, t.askTomorrow(at('day', d)), d, 1, 2),
        hier: (d) => timelineQ(`hier : ${at('day', d)}`, t.askYesterday(at('day', d)), d, 1, 0),
        "aujourd'hui après hier": (d) =>
            timelineQ(`aujourd'hui après hier : ${at('day', d - 1)}`, t.askTodayFromYesterday(at('day', d - 1)), d, 0, 1),
        "aujourd'hui avant demain": (d) =>
            timelineQ(`aujourd'hui avant demain : ${at('day', d + 1)}`, t.askTodayFromTomorrow(at('day', d + 1)), d, 2, 1),
    };

    /** Quel mot pour cette case ? (hier ou demain) */
    function wordQ(which: 'hier' | 'demain'): Question {
        const ask = which === 'hier' ? 0 : 2;
        const d = rand(0, 6);
        const cells: Cell[] = [0, 1, 2].map((k) => ({
            label: k === ask ? '?' : k === 1 ? t.today : '',
            value: at('day', d + k - 1),
            target: k === ask,
        }));
        const answer = labels[ask];
        return {
            id: `mot : ${which}`, type: 'choice',
            prompt: { visual: <>{<Timeline cells={cells} />}{question(t.whichWord)}</> }, say: t.whichWord,
            choices: shuffle(labels).map((label) => ({ label })), answer, choiceClass: 'calendar',
            reveal: answer, afterSay: answer,
        };
    }

    /** Le vrai jour d'aujourd'hui (d'après l'horloge de l'appareil) */
    function realQ(): Question {
        const d = realDayIndex();
        const cells: Cell[] = [0, 1, 2].map((k) => ({ label: labels[k], value: k === 1 ? '?' : '', target: k === 1 }));
        return {
            id: 'vrai jour', type: 'choice',
            prompt: { visual: <>{<Timeline cells={cells} />}{question(t.realToday)}</> }, say: t.realToday,
            choices: nameChoices('day', d), answer: at('day', d), choiceClass: 'calendar',
            reveal: at('day', d), afterSay: at('day', d),
        };
    }

    const time: Activity = {
        id: 'hier-demain', icon: '⏳', ...t.timeActivity,
        make: () => {
            const kinds = Object.keys(timeBuilders);
            const qs = unique(5, (q) => timeBuilders[kinds[q % kinds.length]](rand(0, 6)));
            const words = sample(['hier', 'demain'] as const, 2).map(wordQ);
            // le vrai jour en dernier, comme une petite conclusion
            return [...shuffle([...qs, ...words]), realQ()];
        },
        makeFor: (qid) => {
            if (qid === 'vrai jour') return realQ();
            if (qid === 'mot : hier') return wordQ('hier');
            if (qid === 'mot : demain') return wordQ('demain');
            const [kind, name] = qid.split(' : ');
            const i = indexOf('day', name);
            if (i < 0 || !timeBuilders[kind]) return null;
            // l'identifiant contient le jour affiché ; on retrouve « aujourd'hui »
            const d = kind === "aujourd'hui après hier" ? i + 1 : kind === "aujourd'hui avant demain" ? i - 1 : i;
            return timeBuilders[kind](d);
        },
    };

    return [
        sequenceActivity('day', t.daysActivity, '📆', 'jours'),
        sequenceActivity('month', t.monthsActivity, '🗓️', 'mois'),
        time,
    ];
}
