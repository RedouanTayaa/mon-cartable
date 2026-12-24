/* Coran : écouter une sourate dans le lecteur verrouillé */
import { Head, Link, router } from '@inertiajs/react';
import { useRef, type CSSProperties } from 'react';
import LockedVideo from '@/components/LockedVideo';
import NotFound from '@/components/NotFound';
import { CORAN, findSourate, SOURATES } from '@/content/coran';
import { url } from '@/lib/core';
import type { Profile } from '@/lib/types';

interface Props {
    profile: Profile;
    sourateId: string;
    listens: Record<string, number>;
}

export default function CoranPlayer({ profile, sourateId, listens }: Props) {
    const sourate = findSourate(sourateId);
    const startedAt = useRef(Date.now());
    if (!sourate) return <NotFound profile={profile} />;

    // Chaque écoute complète est enregistrée (elle apparaît dans le suivi)
    function listened(seconds: number) {
        router.post(
            url.results(profile.id),
            {
                subject: 'coran', activity: sourate!.id, score: 1, total: 1, stars: 3,
                duration_seconds: seconds || Math.round((Date.now() - startedAt.current) / 1000),
                details: [],
            },
            { preserveState: true, preserveScroll: true },
        );
        startedAt.current = Date.now();
    }

    const others = SOURATES.filter((s) => s.id !== sourate.id);

    return (
        <div className="screen coran" style={{ '--accent': CORAN.color } as CSSProperties}>
            <Head title={sourate.latin} />
            <header className="topbar">
                <Link className="btn-round" href={url.coran(profile.id)} aria-label="Retour">←</Link>
                <h1 className="topbar-title">
                    <span className="ar" dir="rtl">{sourate.nom}</span>
                    <span className="topbar-native">{sourate.latin}</span>
                </h1>
                {listens[sourate.id] ? <span className="who-chip" style={{ background: CORAN.color }}>✅ {listens[sourate.id]} fois</span> : null}
            </header>

            <LockedVideo
                key={sourate.id}
                videoId={sourate.video}
                title={<span className="ar" dir="rtl">{sourate.nom}</span>}
                onListened={listened}
                endScreen={
                    <div className="video-others">
                        <p>Écouter une autre sourate :</p>
                        <div className="video-others-list">
                            {others.map((s) => (
                                <Link key={s.id} href={url.sourate(profile.id, s.id)} className="video-other ar" dir="rtl">{s.nom}</Link>
                            ))}
                        </div>
                    </div>
                }
            />
        </div>
    );
}
