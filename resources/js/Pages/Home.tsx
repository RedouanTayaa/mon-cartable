/* Accueil d'un enfant : les matières */
import { Head, Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { DEFI, SUBJECTS } from '@/content';
import { CORAN } from '@/content/coran';
import { dirOf, langClass, url } from '@/lib/core';
import { earnedBadges } from '@/lib/badges';
import type { BestStars, Profile, ProfileStats } from '@/lib/types';

interface Props {
    profile: Profile;
    best: BestStars;
    defiToday: boolean;
    stats: ProfileStats;
}

export default function Home({ profile, best, defiToday, stats }: Props) {
    const badges = earnedBadges(stats, best).filter((b) => b.earned).length;
    const total = Object.values(best).reduce((a, b) => a + b, 0);
    const starsOf = (subjectId: string) =>
        Object.entries(best).filter(([k]) => k.startsWith(subjectId + '/')).reduce((a, [, v]) => a + v, 0);

    return (
        <div className="screen home">
            <Head title={profile.name} />
            <header className="home-header">
                <h1 className="home-title with-avatar">
                    <span className="hello-avatar" style={{ background: profile.color }}>{profile.avatar}</span>
                    Bonjour {profile.name} !
                    <small>Que veux-tu réviser ?</small>
                </h1>
                <div className="header-actions">
                    <div className="star-pill" aria-label="Étoiles gagnées"><span className="s">★</span> {total}</div>
                    <Link className="badge-pill" href={url.badges(profile.id)} aria-label="Mes badges" title="Mes badges">🏅 {badges}</Link>
                    <Link className="btn-round" href={url.progress(profile.id)} aria-label="Suivi des résultats" title="Suivi des résultats">📈</Link>
                    <Link className="btn-round" href={url.profiles()} aria-label="Changer de joueur" title="Changer de joueur">👥</Link>
                </div>
            </header>
            <Link href={url.activity(profile.id, DEFI.id, 'jour')} className={`defi-banner card-3d ${defiToday ? 'done' : ''}`}>
                <span className="defi-icon">⭐</span>
                <span className="defi-text">
                    <strong>Le défi du jour</strong>
                    <small>2 questions de chaque matière, et ce que tu dois revoir</small>
                </span>
                {stats.defiStreak > 0 && <span className="defi-state">🔥 {stats.defiStreak} jour{stats.defiStreak > 1 ? 's' : ''} de suite</span>}
                <span className="defi-state">{defiToday ? '✅ Fait aujourd’hui' : 'C’est parti !'}</span>
            </Link>
            <div className="subject-grid">
                {SUBJECTS.map((s) => (
                    <Link key={s.id} href={url.subject(profile.id, s.id)} className="subject-card card-3d" style={{ '--accent': s.color } as CSSProperties}>
                        <span className="icon">{s.icon}</span>
                        <span className="name">{s.name}</span>
                        {s.native && <span className={`native ${langClass(s.lang)}`} dir={dirOf(s.lang)}>{s.native}</span>}
                        <span className="progress">★ {starsOf(s.id)} / {s.activities.length * 3}</span>
                    </Link>
                ))}
                <Link href={url.coran(profile.id)} className="subject-card card-3d" style={{ '--accent': CORAN.color } as CSSProperties}>
                    <span className="icon">{CORAN.icon}</span>
                    <span className="name">{CORAN.name}</span>
                    <span className="native ar" dir="rtl">{CORAN.native}</span>
                    <span className="progress">▶ Écouter les sourates</span>
                </Link>
            </div>
        </div>
    );
}
