/* Suivi des résultats dans le temps (espace parent) */
import { Head, Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import Stars from '@/components/Stars';
import { describe, resolveItem, SUBJECTS } from '@/content';
import { CORAN, SOURATES } from '@/content/coran';
import { langClass, url } from '@/lib/core';
import type { Profile } from '@/lib/types';

interface ActivityStats {
    plays: number;
    best: number;
    lastStars: number;
    lastAt: string;
    successRate: number;
}

interface Props {
    profile: Profile;
    summary: { plays: number; stars: number; minutes: number; activeDays: number };
    activities: Record<string, ActivityStats>;
    days: { date: string; count: number }[];
    weak: { key: string; item: string; seen: number; missed: number; streak: number }[];
    masteryStreak: number;
    recent: { id: number; key: string; score: number; total: number; stars: number; at: string }[];
}

const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow' });
const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function Progress({ profile, summary, activities, days, weak, masteryStreak, recent }: Props) {
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    return (
        <div className="screen progress-page" style={{ '--accent': profile.color } as CSSProperties}>
            <Head title={`Suivi de ${profile.name}`} />
            <header className="topbar">
                <Link className="btn-round" href={url.home(profile.id)} aria-label="Retour">←</Link>
                <h1 className="topbar-title">📈 Suivi de {profile.name}</h1>
                <span className="who-chip" style={{ background: profile.color }}>{profile.avatar}</span>
            </header>

            <section className="tiles">
                <Tile value={summary.plays} label="exercices faits" />
                <Tile value={`★ ${summary.stars}`} label="étoiles gagnées" />
                <Tile value={summary.minutes} label="minutes de travail" />
                <Tile value={summary.activeDays} label="jours d’entraînement" />
            </section>

            <section className="panel">
                <h2>Les 14 derniers jours</h2>
                <div className="days">
                    {days.map((d) => {
                        const date = new Date(`${d.date}T12:00:00`);
                        return (
                            <div key={d.date} className="day" title={`${dateFmt.format(date)} : ${d.count} exercice(s)`}>
                                <span className="day-count">{d.count || ''}</span>
                                <span className="day-bar" style={{ height: `${(d.count / maxDay) * 100}%` }} />
                                <span className="day-label">{dayFmt.format(date)}</span>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="panel">
                <h2>À retravailler</h2>
                <p className="panel-help">
                    Ce qui a été raté et pas encore réussi {masteryStreak} fois de suite. Ces éléments reviennent
                    automatiquement dans les exercices (jusqu’à 4 questions sur 10) jusqu’à ce qu’ils soient acquis.
                </p>
                {weak.length === 0 ? (
                    <p className="all-good">👏 Rien à retravailler pour l’instant !</p>
                ) : (
                    <div className="weak-list">
                        {weak.map((raw) => {
                            const w = { ...raw, ...resolveItem(raw.key, raw.item) };
                            const { subject, activity } = describe(w.key);
                            return (
                                <span key={`${raw.key}|${raw.item}`} className="weak" style={{ '--accent': subject?.color } as CSSProperties}>
                                    <span className="weak-where">{activity?.icon} {activity?.title ?? w.key}</span>
                                    <strong className={langClass(subject?.lang)}>{w.item}</strong>
                                    <span className="weak-count" title={`raté ${w.missed} fois sur ${w.seen}`}>{w.missed}/{w.seen}</span>
                                    <span className="mastery" title={`réussi ${w.streak} fois de suite sur ${masteryStreak}`}>
                                        {Array.from({ length: masteryStreak }, (_, i) => (
                                            <i key={i} className={i < w.streak ? 'on' : ''} />
                                        ))}
                                    </span>
                                </span>
                            );
                        })}
                    </div>
                )}
            </section>

            <section className="panel">
                <h2>Par matière</h2>
                {SUBJECTS.map((s) => (
                    <div key={s.id} className="subject-stats">
                        <h3 style={{ color: s.color }}>{s.icon} {s.name}</h3>
                        <table>
                            <thead>
                                <tr><th>Exercice</th><th>Parties</th><th>Meilleur</th><th>Dernier</th><th>Réussite</th></tr>
                            </thead>
                            <tbody>
                                {s.activities.map((a) => {
                                    const st = activities[`${s.id}/${a.id}`];
                                    return (
                                        <tr key={a.id} className={st ? '' : 'never'}>
                                            <td>{a.icon} {a.title}</td>
                                            <td>{st?.plays ?? '—'}</td>
                                            <td>{st ? <Stars value={st.best} /> : '—'}</td>
                                            <td>{st ? dateFmt.format(new Date(st.lastAt)) : 'jamais'}</td>
                                            <td>{st ? <Rate value={st.successRate} /> : '—'}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ))}
            </section>

            <section className="panel">
                <h2>{CORAN.icon} Coran</h2>
                <div className="subject-stats">
                    <table>
                        <thead>
                            <tr><th>Sourate</th><th>Écoutes</th><th>Dernière écoute</th></tr>
                        </thead>
                        <tbody>
                            {SOURATES.map((s) => {
                                const st = activities[`coran/${s.id}`];
                                return (
                                    <tr key={s.id} className={st ? '' : 'never'}>
                                        <td><span className="ar" dir="rtl">{s.nom}</span> <small>({s.latin})</small></td>
                                        <td>{st?.plays ?? '—'}</td>
                                        <td>{st ? dateFmt.format(new Date(st.lastAt)) : 'jamais'}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="panel">
                <h2>Dernières séances</h2>
                {recent.length === 0 ? (
                    <p className="panel-help">Aucun exercice terminé pour l’instant.</p>
                ) : (
                    <ul className="recent">
                        {recent.map((r) => {
                            const { subject, activity } = describe(r.key);
                            return (
                                <li key={r.id}>
                                    <span className="recent-when">{dateTimeFmt.format(new Date(r.at))}</span>
                                    <span className="recent-what">{subject?.icon} {activity?.title ?? r.key}</span>
                                    <span className="recent-score">{r.score}/{r.total}</span>
                                    <Stars value={r.stars} />
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </div>
    );
}

function Tile({ value, label }: { value: string | number; label: string }) {
    return (
        <div className="tile-stat">
            <strong>{value}</strong>
            <span>{label}</span>
        </div>
    );
}

function Rate({ value }: { value: number }) {
    const cls = value >= 80 ? 'good' : value >= 50 ? 'mid' : 'low';
    return <span className={`rate ${cls}`}>{value} %</span>;
}
