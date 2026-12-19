/*
 * Lecteur d'exercice : enchaîne les questions, félicite, compte les étoiles.
 * Chaque partie tire de nouvelles questions au hasard (activity.make()).
 */
import { Link } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { dirOf, langClass, phrasesFor, pick, shake, sounds, speech, wait } from '@/lib/core';
import { buildRun } from '@/lib/review';
import type { Activity, Question, Subject } from '@/lib/types';
import { ChoiceView, ComposeView, OrderView, PayView, TensView, WriteView, type QuestionCtx } from './questions';

export interface RunResult {
    score: number;
    total: number;
    stars: number;
    durationSeconds: number;
    details: { item: string; mistakes: number }[];
}

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface Props {
    subject: Subject;
    activity: Activity;
    backHref: string;
    /** Éléments ratés à reposer en priorité */
    review: string[];
    saveState: SaveState;
    onFinish: (result: RunResult) => void;
}

const starsFor = (score: number, total: number) => {
    const r = total ? score / total : 0;
    return r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1;
};

export default function Player({ subject, activity, backHref, review, saveState, onFinish }: Props) {
    const [run, setRun] = useState(0);
    // La liste « à revoir » est relue à chaque nouvelle partie (elle change après chaque enregistrement)
    const reviewRef = useRef(review);
    reviewRef.current = review;
    const questions = useMemo(() => buildRun(activity, reviewRef.current), [activity, run]);
    const [index, setIndex] = useState(0);
    const [solved, setSolved] = useState(false);
    // texte affiché après la réponse quand il dépend de ce que l'enfant a construit
    const [solvedReveal, setSolvedReveal] = useState<string | null>(null);
    const [marks, setMarks] = useState<number[]>([]); // erreurs par question terminée
    const [result, setResult] = useState<RunResult | null>(null);
    const [toast, setToast] = useState<{ text: string; kind: string; lang: string; visible: boolean } | null>(null);

    const alive = useRef(true);
    const runRef = useRef(0);
    const mistakes = useRef(0);
    const solvedRef = useRef(false);
    const startedAt = useRef(Date.now());

    const q: Question = questions[index];
    // langue de la question en cours (le défi du jour mélange les matières)
    const lang = q.lang ?? subject.lang;
    const words = phrasesFor(lang);
    const instr = activity.instruction;
    const instrLang = instr.lang ?? subject.lang;

    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            speech.stop();
        };
    }, []);

    // Lecture automatique de la consigne puis de la question
    useEffect(() => {
        if (result) return;
        const cur = questions[index];
        const auto = cur.say && cur.autoSay !== false;
        const qLang = cur.sayLang ?? cur.lang ?? subject.lang;
        const sayAll = (first: boolean) => {
            if (first) void speech.say(instr.text, instrLang);
            if (cur.intro) void speech.say(cur.intro.text, cur.intro.lang ?? qLang, { queue: first });
            if (auto) void speech.say(cur.say, qLang, { queue: first || !!cur.intro });
        };
        if (index === 0) {
            sayAll(true);
            return;
        }
        if (!auto && !cur.intro) return;
        const t = setTimeout(() => sayAll(false), 300);
        return () => clearTimeout(t);
    }, [questions, index]); // eslint-disable-line react-hooks/exhaustive-deps

    // Le message en bas disparaît tout seul
    useEffect(() => {
        if (!toast?.visible) return;
        const t = setTimeout(() => setToast((x) => (x ? { ...x, visible: false } : x)), 1400);
        return () => clearTimeout(t);
    }, [toast]);

    const showToast = (text: string, kind: string, l: string) => setToast({ text, kind, lang: l, visible: true });

    function finish(allMarks: number[]) {
        const score = allMarks.filter((m) => m === 0).length;
        const res: RunResult = {
            score,
            total: questions.length,
            stars: starsFor(score, questions.length),
            durationSeconds: Math.round((Date.now() - startedAt.current) / 1000),
            details: questions.map((qq, i) => ({ item: qq.id, mistakes: allMarks[i] ?? 0 })),
        };
        setResult(res);
        sounds.win();
        void speech.say(['', 'Continue, tu vas y arriver !', 'Très bien !', 'Parfait !'][res.stars], 'fr-FR');
        if (res.stars === 3) confetti();
        onFinish(res);
    }

    const ctx: QuestionCtx = {
        lang,
        say: (text, l) => void speech.say(text, l ?? q.sayLang ?? lang),
        mistake(node, message, messageLang) {
            if (solvedRef.current) return;
            mistakes.current++;
            sounds.bad();
            shake(node);
            showToast(message ?? pick(words.retry), 'bad', message ? (messageLang ?? 'fr') : lang);
        },
        async success(opts) {
            if (solvedRef.current) return;
            solvedRef.current = true;
            setSolvedReveal(opts?.reveal ?? null);
            const afterSay = opts?.afterSay ?? q.afterSay;
            setSolved(true);
            const myRun = runRef.current;
            const allMarks = [...marks, mistakes.current];
            setMarks(allMarks);
            sounds.good();
            const praise = pick(words.praise);
            showToast(praise, 'good', lang);

            await wait(400);
            if (!alive.current || myRun !== runRef.current) return;
            const spoken = afterSay ? speech.say(afterSay, q.sayLang ?? lang) : speech.say(praise, lang);
            await Promise.race([Promise.all([spoken, wait(900)]), wait(q.explain ? 8000 : 4500)]);
            await wait(q.explain ? 1000 : 450);
            if (!alive.current || myRun !== runRef.current) return;

            if (index + 1 >= questions.length) {
                finish(allMarks);
            } else {
                mistakes.current = 0;
                solvedRef.current = false;
                setSolved(false);
                setSolvedReveal(null);
                setIndex(index + 1);
            }
        },
    };

    function replay() {
        speech.stop();
        runRef.current++;
        mistakes.current = 0;
        solvedRef.current = false;
        startedAt.current = Date.now();
        setRun((r) => r + 1);
        setIndex(0);
        setMarks([]);
        setSolved(false);
        setSolvedReveal(null);
        setResult(null);
    }

    const promptLang = q.prompt?.lang ?? lang;
    const reveal = solvedReveal ?? q.reveal;
    const promptText = solved && reveal ? reveal : q.prompt?.text;

    return (
        <div className="screen activity" style={{ '--accent': subject.color } as CSSProperties}>
            <header className="topbar">
                <Link className="btn-round" href={backHref} aria-label="Retour">←</Link>
                <h1 className="topbar-title">{activity.icon} {activity.title}</h1>
                <div className="dots" aria-hidden="true">
                    {questions.map((_, i) => (
                        <span
                            key={i}
                            className={`dot ${i < marks.length ? (marks[i] === 0 ? 'ok' : 'meh') : i === index && !result ? 'current' : ''}`}
                        />
                    ))}
                </div>
            </header>

            <section className="instruction">
                <button className="btn-round accent" type="button" aria-label="Écouter la consigne" onClick={() => void speech.say(instr.text, instrLang)}>
                    🔊
                </button>
                <div>
                    <p className={`instruction-text ${langClass(instrLang)}`} dir={dirOf(instrLang)}>{instr.text}</p>
                    {instr.help && <p className="instruction-help">{instr.help}</p>}
                </div>
            </section>

            {result ? (
                <main className="stage enter">
                    <div className="result">
                        <div className="result-stars">
                            {[1, 2, 3].map((n) => (
                                <span key={n} className={`star ${n <= result.stars ? 'on' : ''}`} style={{ animationDelay: `${n * 0.25}s` }}>★</span>
                            ))}
                        </div>
                        <h2>{['', 'Continue, tu vas y arriver !', 'Très bien !', 'Parfait, bravo !'][result.stars]}</h2>
                        <p className="result-score">{result.score} / {result.total} réussis du premier coup</p>
                        <p className={`save-state ${saveState}`}>
                            {saveState === 'saving' && 'Enregistrement…'}
                            {saveState === 'saved' && '✓ Résultat enregistré'}
                            {saveState === 'error' && '⚠️ Le résultat n’a pas pu être enregistré'}
                        </p>
                        <div className="result-actions">
                            <button className="btn" type="button" onClick={replay}>🔄 Rejouer</button>
                            <Link className="btn secondary" href={backHref}>📚 Autres exercices</Link>
                        </div>
                    </div>
                </main>
            ) : (
                <main className="stage enter" key={`${run}-${index}`}>
                    <div className="prompt">
                        {q.review && <span className="review-badge">🔁 On révise</span>}
                        {q.intro && (
                            <div className="prompt-intro">
                                {q.intro.label && <span className="prompt-intro-label">{q.intro.label}</span>}
                                <span className={langClass(q.intro.lang ?? lang)} dir={dirOf(q.intro.lang ?? lang)}>{q.intro.text}</span>
                            </div>
                        )}
                        {q.prompt?.visual && <div className="prompt-visual">{q.prompt.visual}</div>}
                        {q.prompt?.emoji && <div className="prompt-emoji">{q.prompt.emoji}</div>}
                        {promptText && (
                            <div className={`prompt-text ${langClass(promptLang)} ${solved && reveal ? 'pop' : ''}`} dir={dirOf(promptLang)}>
                                {promptText}
                            </div>
                        )}
                        {solved && q.explain && <div className="prompt-note">{q.explain}</div>}
                        {q.say && (
                            <button className="btn-listen" type="button" aria-label="Écouter" onClick={() => ctx.say(q.say!)}>🔊</button>
                        )}
                    </div>
                    {q.type === 'choice' && <ChoiceView q={q} ctx={ctx} />}
                    {q.type === 'order' && <OrderView q={q} ctx={ctx} />}
                    {q.type === 'tens' && <TensView q={q} ctx={ctx} />}
                    {q.type === 'compose' && <ComposeView q={q} ctx={ctx} />}
                    {q.type === 'pay' && <PayView q={q} ctx={ctx} />}
                    {q.type === 'write' && <WriteView q={q} ctx={ctx} />}
                </main>
            )}

            <div
                className={`toast ${toast?.visible ? 'show' : ''} ${toast?.kind ?? ''} ${langClass(toast?.lang)}`}
                dir={dirOf(toast?.lang)}
                role="status"
            >
                {toast?.text}
            </div>
        </div>
    );
}

/** Petits confettis pour 3 étoiles */
function confetti() {
    const items = ['⭐', '🎉', '✨', '🌟', '🎈'];
    for (let i = 0; i < 36; i++) {
        const c = document.createElement('span');
        c.className = 'confetti';
        c.textContent = pick(items);
        c.style.left = `${Math.random() * 100}vw`;
        c.style.animationDuration = `${1.8 + Math.random() * 1.8}s`;
        c.style.animationDelay = `${Math.random() * 0.6}s`;
        document.body.append(c);
        setTimeout(() => c.remove(), 4500);
    }
}
