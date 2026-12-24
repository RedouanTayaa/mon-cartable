/* Mes badges : ceux gagnés, et ceux qu'il reste à gagner */
import { Head, Link } from '@inertiajs/react';
import { earnedBadges } from '@/lib/badges';
import { url } from '@/lib/core';
import type { BestStars, Profile, ProfileStats } from '@/lib/types';

export default function Badges({ profile, best, stats }: { profile: Profile; best: BestStars; stats: ProfileStats }) {
    const badges = earnedBadges(stats, best);
    const gagnes = badges.filter((b) => b.earned).length;
    return (
        <div className="screen badges-page">
            <Head title="Mes badges" />
            <header className="topbar">
                <Link className="btn-round" href={url.home(profile.id)} aria-label="Accueil">🏠</Link>
                <h1 className="topbar-title">🏅 Mes badges <span className="topbar-native">{gagnes} / {badges.length}</span></h1>
                <span className="who-chip" style={{ background: profile.color }}>{profile.avatar} {profile.name}</span>
            </header>
            {stats.defiStreak > 0 && (
                <p className="streak-line">🔥 Défi du jour : <strong>{stats.defiStreak} jour{stats.defiStreak > 1 ? 's' : ''} de suite</strong> !</p>
            )}
            <div className="badge-grid">
                {badges.map((b) => (
                    <div key={b.id} className={`badge ${b.earned ? 'earned' : 'locked'}`}>
                        <span className="badge-icon">{b.icon}</span>
                        <strong className="badge-title">{b.title}</strong>
                        <span className="badge-how">{b.how}</span>
                        {b.earned ? (
                            <span className="badge-state">✅ Gagné !</span>
                        ) : (
                            <span className="badge-progress" aria-label={`${b.now} sur ${b.goal}`}>
                                <span style={{ width: `${(b.now / b.goal) * 100}%` }} />
                                <em>{b.now} / {b.goal}</em>
                            </span>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
