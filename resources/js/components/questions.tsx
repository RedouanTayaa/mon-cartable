/* Les types de questions : choisir, remettre dans l'ordre, construire un nombre, décomposer en additions. */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { dirOf, langClass, plural, shuffleDifferent, sounds } from '@/lib/core';
import type { ChoiceQuestion, ComposeQuestion, OrderQuestion, PayQuestion, TensQuestion, WriteQuestion } from '@/lib/types';
import Money from './Money';

/** Ce que le lecteur d'exercice donne à chaque question */
export interface QuestionCtx {
    lang: string;
    say: (text: string, lang?: string) => void;
    /** reveal / afterSay : remplacent ceux de la question (quand la réponse dépend de l'enfant) */
    success: (opts?: { reveal?: string; afterSay?: string }) => void;
    mistake: (node?: HTMLElement | null, message?: string, messageLang?: string) => void;
}

/* ---------- Choisir la bonne réponse ---------- */
export function ChoiceView({ q, ctx }: { q: ChoiceQuestion; ctx: QuestionCtx }) {
    const lang = q.choiceLang ?? ctx.lang;
    const [wrong, setWrong] = useState<number[]>([]);
    const [right, setRight] = useState<number | null>(null);

    return (
        <div className={`choices ${q.choiceClass ?? ''} n${q.choices.length}`} dir={dirOf(lang)}>
            {q.choices.map((c, i) => {
                const value = c.value !== undefined ? c.value : c.label;
                const isWrong = wrong.includes(i);
                return (
                    <button
                        key={i}
                        type="button"
                        className={`choice ${langClass(lang)} ${right === i ? 'correct' : ''} ${isWrong ? 'wrong' : ''}`}
                        disabled={right !== null || isWrong}
                        onClick={(e) => {
                            if (value === q.answer) {
                                setRight(i);
                                ctx.success();
                            } else {
                                setWrong((w) => [...w, i]);
                                ctx.mistake(e.currentTarget);
                            }
                        }}
                    >
                        {c.label}
                    </button>
                );
            })}
        </div>
    );
}

/* ---------- Toucher les morceaux dans l'ordre ---------- */
export function OrderView({ q, ctx }: { q: OrderQuestion; ctx: QuestionCtx }) {
    const lang = q.lang ?? ctx.lang;
    const labels = q.display ?? q.pieces;
    // on mélange les morceaux tels qu'ils sont affichés (deux syllabes identiques
    // peuvent avoir des formes différentes selon leur place dans le mot)
    const [bank] = useState(() =>
        shuffleDifferent(q.pieces.map((text, i) => ({ text, label: labels[i] }))).map((t, i) => ({ ...t, i })),
    );
    const [used, setUsed] = useState<number[]>([]);
    const pos = used.length;
    const done = pos === q.pieces.length;

    return (
        <>
            <div className={`order-line ${langClass(lang)} ${done ? 'done' : ''}`} dir={dirOf(lang)}>
                {done && q.joined ? (
                    <span className="joined">{q.joined}</span>
                ) : (
                    q.pieces.map((_, i) => (
                        <span key={i} className={`slot ${i < pos ? 'filled' : ''}`}>{i < pos ? labels[i] : ''}</span>
                    ))
                )}
            </div>
            <div className={`order-bank ${langClass(lang)}`} dir={dirOf(lang)}>
                {bank.map((tile) => {
                    const isUsed = used.includes(tile.i);
                    return (
                        <button
                            key={tile.i}
                            type="button"
                            className={`tile ${langClass(lang)} ${isUsed ? 'used' : ''}`}
                            disabled={isUsed || done}
                            onClick={(e) => {
                                if (tile.label !== labels[pos]) return ctx.mistake(e.currentTarget);
                                const next = [...used, tile.i];
                                setUsed(next);
                                if (next.length === q.pieces.length) {
                                    ctx.success();
                                } else {
                                    sounds.tap();
                                    if (q.sayPieces !== false) ctx.say(tile.text, lang);
                                }
                            }}
                        >
                            {tile.label}
                        </button>
                    );
                })}
            </div>
        </>
    );
}

/* ---------- Construire un nombre (centaines / dizaines / unités) ---------- */
export function TensView({ q, ctx }: { q: TensQuestion; ctx: QuestionCtx }) {
    const C = Math.floor(q.target / 100);
    const T = Math.floor(q.target / 10) % 10;
    const U = q.target % 10;
    const [c, setC] = useState(0);
    const [t, setT] = useState(0);
    const [u, setU] = useState(0);
    const [done, setDone] = useState(false);

    const step = (set: (fn: (n: number) => number) => void, delta: number) => () => {
        sounds.tap();
        set((n) => Math.min(9, Math.max(0, n + delta)));
    };

    const column = (cls: string, label: string, count: string, set: typeof setT, blocks: ReactNode) => (
        <div className={`tens-col ${cls}`}>
            <h3>{label}</h3>
            <div className="stepper">
                <button className="step" type="button" aria-label="Enlever" disabled={done} onClick={step(set, -1)}>−</button>
                <div className="count">{count}</div>
                <button className="step" type="button" aria-label="Ajouter" disabled={done} onClick={step(set, +1)}>+</button>
            </div>
            {blocks}
        </div>
    );

    function check(e: MouseEvent<HTMLButtonElement>) {
        if ((!q.hundreds || c === C) && t === T && u === U) {
            setDone(true);
            ctx.success();
        } else if (q.hundreds && c !== C) {
            ctx.mistake(e.currentTarget, 'Regarde le chiffre vert : ce sont les centaines !', 'fr');
        } else if (t !== T) {
            ctx.mistake(e.currentTarget, 'Regarde le chiffre bleu : ce sont les dizaines !', 'fr');
        } else {
            ctx.mistake(e.currentTarget, 'Regarde le chiffre rouge : ce sont les unités !', 'fr');
        }
    }

    return (
        <>
            <div className={`tens-board ${q.hundreds ? 'three' : ''} ${done ? 'done' : ''}`}>
                {q.hundreds && column('col-c', 'Centaines', plural(c, 'centaine'), setC,
                    <div className="blocks hundreds-view">
                        {Array.from({ length: c }, (_, i) => <div key={i} className="plate" />)}
                    </div>)}
                {column('col-d', 'Dizaines', plural(t, 'dizaine'), setT,
                    <div className="blocks tens-view">
                        {Array.from({ length: t }, (_, i) => (
                            <div key={i} className="bar">{Array.from({ length: 10 }, (_, k) => <i key={k} />)}</div>
                        ))}
                    </div>)}
                {column('col-u', 'Unités', plural(u, 'unité'), setU,
                    <div className="blocks units-view">
                        {Array.from({ length: u }, (_, i) => <div key={i} className="cube" />)}
                    </div>)}
            </div>
            <button className="btn check" type="button" disabled={done} onClick={check}>✔ Vérifier</button>
        </>
    );
}

/* ---------- Décomposer en plusieurs additions ---------- */
export function ComposeView({ q, ctx }: { q: ComposeQuestion; ctx: QuestionCtx }) {
    const [parts, setParts] = useState<number[]>([]);
    const [done, setDone] = useState(false);
    const chain = (list: number[]) => list.join(' + ');

    function add(v: number, node: HTMLElement) {
        const next = [...parts, v];
        const sum = next.reduce((a, b) => a + b, 0);
        if (sum > q.target) {
            return ctx.mistake(node, `Trop grand : ${chain(next)} = ${sum}. Il faut ${q.target}.`, 'fr');
        }
        if (q.count && next.length === q.count && sum !== q.target) {
            return ctx.mistake(node, `${chain(next)} = ${sum}, pas ${q.target}. Essaie un autre nombre.`, 'fr');
        }
        sounds.tap();
        setParts(next);
        if (sum === q.target) {
            setDone(true);
            ctx.success({
                reveal: `${q.target} = ${chain(next)}`,
                afterSay: `${q.target} égale ${next.join(' plus ')}`,
            });
        }
    }

    const empty = q.count ? Math.max(0, q.count - parts.length) : 1;

    return (
        <>
            <div className={`compose-line ${done ? 'done' : ''}`}>
                <span className="compose-target">{q.target}</span>
                <span className="compose-eq">=</span>
                {parts.map((p, i) => (
                    <span key={i} className="compose-part-wrap">
                        {i > 0 && <span className="compose-plus">+</span>}
                        <span className={`compose-part ${p === 10 ? 'ten' : p === 100 ? 'hundred' : ''}`}>{p}</span>
                    </span>
                ))}
                {!done && Array.from({ length: empty }, (_, i) => (
                    <span key={`e${i}`} className="compose-part-wrap">
                        {(parts.length > 0 || i > 0) && <span className="compose-plus">+</span>}
                        <span className="compose-part empty">?</span>
                    </span>
                ))}
            </div>
            <div className="compose-palette">
                {q.parts.map((v) => (
                    <button
                        key={v}
                        type="button"
                        className={`tile compose-tile ${v === 10 ? 'ten' : v === 100 ? 'hundred' : ''}`}
                        disabled={done}
                        onClick={(e) => add(v, e.currentTarget)}
                    >
                        {v}
                    </button>
                ))}
            </div>
            <button
                type="button"
                className="btn secondary"
                disabled={done || parts.length === 0}
                onClick={() => setParts((p) => p.slice(0, -1))}
            >
                ⌫ Effacer
            </button>
        </>
    );
}

/* ---------- Payer avec la monnaie ---------- */
export function PayView({ q, ctx }: { q: PayQuestion; ctx: QuestionCtx }) {
    // le porte-monnaie, du plus grand au plus petit ; on retient les positions données
    const [wallet] = useState(() => [...q.wallet].sort((a, b) => b - a));
    const [given, setGiven] = useState<number[]>([]);
    const [done, setDone] = useState(false);
    const sum = given.reduce((s, i) => s + wallet[i], 0);

    function give(i: number) {
        if (done) return;
        sounds.tap();
        setGiven((g) => [...g, i]);
    }
    function takeBack(i: number) {
        if (done) return;
        sounds.tap();
        setGiven((g) => g.filter((x) => x !== i));
    }

    function pay(e: MouseEvent<HTMLButtonElement>) {
        if (sum === q.price) {
            setDone(true);
            const parts = given.map((i) => wallet[i]).sort((a, b) => b - a);
            ctx.success({
                reveal: `${parts.map((v) => `${v} €`).join(' + ')} = ${q.price} €`,
                afterSay: `${parts.join(' plus ')}, égale ${q.price} euros. Bravo, c'est payé !`,
            });
        } else if (sum < q.price) {
            ctx.mistake(e.currentTarget, `Tu donnes ${sum} €. Ce n'est pas assez : il faut ${q.price} €.`, 'fr');
        } else {
            ctx.mistake(e.currentTarget, `Tu donnes ${sum} €. C'est trop : il faut juste ${q.price} €.`, 'fr');
        }
    }

    return (
        <>
            <div className={`pay-board ${done ? 'done' : ''}`}>
                <section className="pay-zone wallet">
                    <h3>👛 Mon porte-monnaie</h3>
                    <div className="money-row">
                        {wallet.map((v, i) =>
                            given.includes(i) ? (
                                <span key={i} className="money-slot" aria-hidden="true" />
                            ) : (
                                <button key={i} type="button" className="money-btn" disabled={done} onClick={() => give(i)}>
                                    <Money value={v} />
                                </button>
                            ),
                        )}
                    </div>
                </section>
                <section className="pay-zone tray">
                    <h3>🤲 Je donne</h3>
                    <div className="money-row">
                        {given.length === 0 && <span className="tray-empty">Touche l’argent pour payer</span>}
                        {given.map((i) => (
                            <button key={i} type="button" className="money-btn" disabled={done} onClick={() => takeBack(i)}>
                                <Money value={wallet[i]} />
                            </button>
                        ))}
                    </div>
                </section>
            </div>
            <button className="btn check" type="button" disabled={done || given.length === 0} onClick={pay}>
                ✔ Payer
            </button>
        </>
    );
}

/* ---------- Écrire au clavier (dictée) ---------- */
// majuscules, espaces en trop et point final ne comptent pas
const normalize = (s: string) =>
    s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/[’']/g, "'").replace(/\s*[.!?]+$/, '');
const withoutAccents = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function WriteView({ q, ctx }: { q: WriteQuestion; ctx: QuestionCtx }) {
    const [value, setValue] = useState('');
    const [tries, setTries] = useState(0);
    const [done, setDone] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const button = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        input.current?.focus();
    }, []);

    function check() {
        const v = normalize(value);
        if (!v || done) return;
        const answers = [q.answer, ...(q.accept ?? [])].map(normalize);
        if (answers.includes(v)) {
            setDone(true);
            ctx.success();
            return;
        }
        setTries((t) => t + 1);
        if (answers.map(withoutAccents).includes(withoutAccents(v))) {
            ctx.mistake(button.current, 'Presque ! Attention aux accents (é, è, à…).', 'fr');
        } else {
            ctx.mistake(button.current, tries >= 1 ? 'Regarde le modèle et recopie-le.' : 'Pas tout à fait… Écoute encore le mot (🔊).', 'fr');
        }
        input.current?.focus();
    }

    return (
        <form
            className={`write ${done ? 'done' : ''} ${q.answer.length > 10 ? 'long' : ''}`}
            onSubmit={(e) => {
                e.preventDefault();
                check();
            }}
        >
            <input
                ref={input}
                className="write-input"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                disabled={done}
                lang="fr"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-label="Écris le mot"
                placeholder="Écris ici…"
            />
            {tries >= 2 && !done && <p className="write-model">Modèle : <b>{q.answer}</b></p>}
            <button ref={button} className="btn check" type="submit" disabled={done || !value.trim()}>
                ✔ Vérifier
            </button>
        </form>
    );
}
