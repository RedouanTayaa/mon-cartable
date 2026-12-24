/* Un exercice : on joue, puis on enregistre le résultat sur le serveur */
import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import NotFound from '@/components/NotFound';
import Player, { type RunResult, type SaveState } from '@/components/Player';
import { DEFI, findSubject } from '@/content';
import { url } from '@/lib/core';
import type { BestStars, Profile } from '@/lib/types';

interface Props {
    profile: Profile;
    best: BestStars;
    subjectId: string;
    activityId: string;
    review: string[];
}

export default function Play({ profile, subjectId, activityId, review }: Props) {
    const subject = findSubject(subjectId);
    const activity = subject?.activities.find((a) => a.id === activityId);
    const [saveState, setSaveState] = useState<SaveState>('idle');

    if (!subject || !activity) return <NotFound profile={profile} />;

    function save(r: RunResult) {
        setSaveState('saving');
        router.post(
            url.results(profile.id),
            {
                subject: subject!.id,
                activity: activity!.id,
                score: r.score,
                total: r.total,
                stars: r.stars,
                duration_seconds: r.durationSeconds,
                details: r.details,
            },
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => setSaveState('saved'),
                onError: () => setSaveState('error'),
                onNetworkError: () => {
                    setSaveState('error');
                    return false;
                },
            },
        );
    }

    return (
        <>
            <Head title={activity.title} />
            <Player
                key={`${subject.id}/${activity.id}`}
                subject={subject}
                activity={activity}
                backHref={
                    subject.id === DEFI.id ? url.home(profile.id)
                        : subject.id === 'coran' ? url.coran(profile.id)
                            : url.subject(profile.id, subject.id)
                }
                review={review}
                saveState={saveState}
                onFinish={save}
            />
        </>
    );
}
