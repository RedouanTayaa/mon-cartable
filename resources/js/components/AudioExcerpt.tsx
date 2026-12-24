/*
 * Fait écouter un court extrait d'une vidéo YouTube, image cachée
 * (pour le quiz « Quelle sourate ? » : le titre de la sourate est écrit sur la vidéo).
 */
import { useEffect, useRef, useState } from 'react';
import { loadYouTubeApi, type YTPlayer } from '@/lib/youtube';

export default function AudioExcerpt({ video, start, seconds }: { video: string; start: number; seconds: number }) {
    const host = useRef<HTMLDivElement>(null);
    const player = useRef<YTPlayer | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'playing' | 'error'>('loading');

    useEffect(() => {
        let alive = true;
        const el = host.current;
        loadYouTubeApi().then((YT) => {
            if (!alive || !el) return;
            const target = document.createElement('div');
            el.replaceChildren(target);
            player.current = new YT.Player(target, {
                host: 'https://www.youtube-nocookie.com',
                videoId: video,
                playerVars: { controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1, origin: window.location.origin },
                events: {
                    onReady: () => alive && setState('ready'),
                    onError: () => alive && setState('error'),
                    onStateChange: (e: { data: number }) => {
                        if (!alive) return;
                        if (e.data === YT.PlayerState.PLAYING) setState('playing');
                        else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) setState('ready');
                    },
                },
            });
        });
        return () => {
            alive = false;
            if (timer.current) clearTimeout(timer.current);
            player.current?.destroy();
            player.current = null;
            el?.replaceChildren();
        };
    }, [video]);

    function listen() {
        const p = player.current;
        if (!p) return;
        if (timer.current) clearTimeout(timer.current);
        p.seekTo(start, true);
        p.playVideo();
        timer.current = setTimeout(() => p.pauseVideo(), seconds * 1000);
    }

    return (
        <div className="excerpt">
            {/* la vidéo est là, mais entièrement cachée : on n'entend que le son */}
            <div className="excerpt-video" ref={host} aria-hidden="true" />
            <button type="button" className={`excerpt-btn ${state}`} onClick={listen} disabled={state === 'loading' || state === 'error'}>
                <span className="excerpt-icon">{state === 'playing' ? '🎶' : '🎧'}</span>
                <span>{state === 'loading' ? 'Chargement…' : state === 'error' ? 'Vidéo indisponible' : state === 'playing' ? 'J’écoute…' : 'Écouter l’extrait'}</span>
            </button>
        </div>
    );
}
