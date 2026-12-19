/* Liste des exercices d'une matière */
import { Head, Link } from '@inertiajs/react';
import { useEffect, useState, type CSSProperties } from 'react';
import Stars from '@/components/Stars';
import NotFound from '@/components/NotFound';
import { findSubject } from '@/content';
import { dirOf, langClass, speech, url } from '@/lib/core';
import type { BestStars, Profile } from '@/lib/types';

interface Props {
    profile: Profile;
    best: BestStars;
    subjectId: string;
    toReview: Record<string, number>;
}

export default function SubjectPage({ profile, best, subjectId, toReview }: Props) {
    const s = findSubject(subjectId);
    const [notice, setNotice] = useState<string | null>(null);

    // Prévenir le parent si la voix de cette langue n'est pas installée
    useEffect(() => {
        if (!s) return;
        const t = setTimeout(() => {
            if (!speech.supported) setNotice('🔇 Ce navigateur ne sait pas lire à voix haute : les exercices marchent, mais sans le son.');
            else if (!speech.hasVoice(s.lang)) {
                setNotice('🔇 Aucune voix pour cette langue n’est installée sur cet appareil. Ajoutez-en une dans les réglages (Accessibilité › Contenu énoncé › Voix).');
            }
        }, 800);
        return () => clearTimeout(t);
    }, [s]);

    if (!s) return <NotFound profile={profile} />;

    return (
        <div className="screen subject" style={{ '--accent': s.color } as CSSProperties}>
            <Head title={s.name} />
            <header className="topbar">
                <Link className="btn-round" href={url.home(profile.id)} aria-label="Accueil">🏠</Link>
                <h1 className="topbar-title">
                    {s.icon} {s.name}
                    {s.native && <span className={`topbar-native ${langClass(s.lang)}`} dir={dirOf(s.lang)}>{s.native}</span>}
                </h1>
                <span className="who-chip" style={{ background: profile.color }}>{profile.avatar} {profile.name}</span>
            </header>
            {notice && <p className="notice">{notice}</p>}
            <div className="activity-grid">
                {s.activities.map((a) => (
                    <Link key={a.id} href={url.activity(profile.id, s.id, a.id)} className="activity-card card-3d">
                        <span className="icon">{a.icon}</span>
                        <span className="body">
                            <span className="title">{a.title}</span>
                            {a.native && <span className="sub ar" dir="rtl">{a.native}</span>}
                            {a.subtitle && <span className="sub">{a.subtitle}</span>}
                            <span className="card-foot">
                                <Stars value={best[`${s.id}/${a.id}`] ?? 0} />
                                {toReview[`${s.id}/${a.id}`] > 0 && (
                                    <span className="review-count" title="Éléments ratés qui reviendront dans la prochaine partie">
                                        🔁 {toReview[`${s.id}/${a.id}`]} à revoir
                                    </span>
                                )}
                            </span>
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
