/* Coran : la liste des sourates à écouter */
import { Head, Link } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import { CORAN, SOURATES } from '@/content/coran';
import { url } from '@/lib/core';
import type { Profile } from '@/lib/types';

interface Props {
    profile: Profile;
    listens: Record<string, number>;
}

export default function CoranIndex({ profile, listens }: Props) {
    return (
        <div className="screen coran" style={{ '--accent': CORAN.color } as CSSProperties}>
            <Head title={CORAN.name} />
            <header className="topbar">
                <Link className="btn-round" href={url.home(profile.id)} aria-label="Accueil">🏠</Link>
                <h1 className="topbar-title">
                    {CORAN.icon} {CORAN.name}
                    <span className="topbar-native ar" dir="rtl">{CORAN.native}</span>
                </h1>
                <span className="who-chip" style={{ background: profile.color }}>{profile.avatar} {profile.name}</span>
            </header>
            <Link href={url.sourate(profile.id, 'quiz')} className="defi-banner quiz-banner card-3d">
                <span className="defi-icon">🎧</span>
                <span className="defi-text">
                    <strong>Quelle sourate ?</strong>
                    <small>Écoute un extrait et retrouve la sourate</small>
                </span>
                <span className="defi-state">C’est parti !</span>
            </Link>
            <div className="sourate-grid">
                {SOURATES.map((s) => (
                    <Link key={s.id} href={url.sourate(profile.id, s.id)} className="sourate-card card-3d">
                        <span className="sourate-num">{s.numero}</span>
                        <span className="sourate-name ar" dir="rtl">{s.nom}</span>
                        <span className="sourate-latin">{s.latin}</span>
                        <span className={`sourate-listens ${listens[s.id] ? 'on' : ''}`}>
                            {listens[s.id] ? `✅ écoutée ${listens[s.id]} fois` : '▶ à écouter'}
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
