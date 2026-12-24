/*
 * Lecteur YouTube « verrouillé » pour les enfants :
 *  - une couche transparente recouvre la vidéo : impossible de cliquer sur le titre,
 *    le logo, les suggestions ou l'écran de fin de YouTube ;
 *  - nos propres gros boutons (lecture, pause, recommencer, répéter, plein écran) ;
 *  - en pause et à la fin, notre propre écran remplace celui de YouTube :
 *    aucune autre vidéo n'est proposée ni lancée automatiquement.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

/* ---------- API YouTube (chargée une seule fois) ---------- */
interface YTPlayer {
    playVideo(): void;
    pauseVideo(): void;
    stopVideo(): void;
    seekTo(seconds: number, allowSeekAhead: boolean): void;
    getCurrentTime(): number;
    getDuration(): number;
    getIframe(): HTMLIFrameElement;
    destroy(): void;
}
interface YTNamespace {
    Player: new (el: HTMLElement, options: Record<string, unknown>) => YTPlayer;
    PlayerState: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number; CUED: number };
}
declare global {
    interface Window {
        YT?: YTNamespace;
        onYouTubeIframeAPIReady?: () => void;
    }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadYouTubeApi(): Promise<YTNamespace> {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (!apiPromise) {
        apiPromise = new Promise((resolve) => {
            window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
            const s = document.createElement('script');
            s.src = 'https://www.youtube.com/iframe_api';
            document.head.append(s);
        });
    }
    return apiPromise;
}

type Phase = 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'error';

interface Props {
    videoId: string;
    title: ReactNode;
    /** appelé à chaque écoute complète (y compris en mode répéter) */
    onListened?: (seconds: number) => void;
    /** ce qu'on affiche sur l'écran de fin (autres sourates…) */
    endScreen?: ReactNode;
}

const REPEATS = [1, 3, 5];
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export default function LockedVideo({ videoId, title, onListened, endScreen }: Props) {
    const frame = useRef<HTMLDivElement>(null);
    const box = useRef<HTMLDivElement>(null);
    const player = useRef<YTPlayer | null>(null);
    const [phase, setPhase] = useState<Phase>('loading');
    const [time, setTime] = useState({ now: 0, total: 0 });
    const [repeat, setRepeat] = useState(1); // nombre d'écoutes voulues
    const done = useRef(0); // écoutes faites dans la série en cours
    const repeatRef = useRef(repeat);
    repeatRef.current = repeat;
    const onListenedRef = useRef(onListened);
    onListenedRef.current = onListened;

    useEffect(() => {
        let alive = true;
        const host = frame.current;
        loadYouTubeApi().then((YT) => {
            if (!alive || !host) return;
            // YouTube remplace l'élément qu'on lui donne : on lui en crée un, hors de React
            const target = document.createElement('div');
            target.id = `yt-${videoId}`; // permet aussi de retrouver le lecteur (YT.get) pendant les tests
            host.replaceChildren(target);
            player.current = new YT.Player(target, {
                host: 'https://www.youtube-nocookie.com',
                videoId,
                playerVars: {
                    controls: 0, disablekb: 1, fs: 0, rel: 0, iv_load_policy: 3, playsinline: 1,
                    modestbranding: 1, cc_load_policy: 0, autoplay: 0, origin: window.location.origin,
                },
                events: {
                    onReady: () => {
                        if (!alive) return;
                        // l'enfant ne peut pas atteindre la vidéo au clavier non plus
                        player.current?.getIframe().setAttribute('tabindex', '-1');
                        setTime({ now: 0, total: player.current?.getDuration() ?? 0 });
                        setPhase('ready');
                    },
                    onError: () => alive && setPhase('error'),
                    onStateChange: (e: { data: number }) => {
                        if (!alive) return;
                        if (e.data === YT.PlayerState.PLAYING) setPhase('playing');
                        else if (e.data === YT.PlayerState.PAUSED) setPhase('paused');
                        else if (e.data === YT.PlayerState.ENDED) {
                            done.current++;
                            onListenedRef.current?.(Math.round(player.current?.getDuration() ?? 0));
                            if (done.current < repeatRef.current) {
                                player.current?.seekTo(0, true); // on réécoute, sans rien proposer d'autre
                                player.current?.playVideo();
                            } else {
                                player.current?.stopVideo(); // efface l'écran de suggestions de YouTube
                                setPhase('ended');
                            }
                        }
                    },
                },
            });
        });
        return () => {
            alive = false;
            player.current?.destroy();
            player.current = null;
            host?.replaceChildren();
        };
    }, [videoId]);

    // Avancement de la vidéo
    useEffect(() => {
        if (phase !== 'playing') return;
        const t = setInterval(() => {
            const p = player.current;
            if (p) setTime({ now: p.getCurrentTime(), total: p.getDuration() });
        }, 500);
        return () => clearInterval(t);
    }, [phase]);

    const play = () => player.current?.playVideo();
    const pause = () => player.current?.pauseVideo();
    const restart = () => {
        done.current = 0;
        player.current?.seekTo(0, true);
        player.current?.playVideo();
    };
    const toggleFullscreen = () => {
        const el = box.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
        if (!el) return;
        if (document.fullscreenElement) void document.exitFullscreen();
        else if (el.requestFullscreen) void el.requestFullscreen();
        else el.webkitRequestFullscreen?.();
    };
    const nextRepeat = () => setRepeat((r) => REPEATS[(REPEATS.indexOf(r) + 1) % REPEATS.length]);

    const pct = time.total ? Math.min(100, (time.now / time.total) * 100) : 0;

    return (
        <div className="locked-video" ref={box}>
            <div className="video-frame">
                <div ref={frame} className="video-host" />
                {/* La couche qui bloque tous les clics sur YouTube (un toucher = pause / lecture) */}
                <div
                    className="video-shield"
                    onClick={() => (phase === 'playing' ? pause() : phase === 'ready' || phase === 'paused' ? play() : undefined)}
                    aria-hidden="true"
                />
                {phase === 'loading' && <div className="video-cover"><span className="video-cover-text">Chargement…</span></div>}
                {phase === 'error' && (
                    <div className="video-cover">
                        <span className="video-cover-text">La vidéo ne peut pas être lue. Vérifie la connexion Internet.</span>
                    </div>
                )}
                {(phase === 'ready' || phase === 'paused') && (
                    <button type="button" className="video-cover" onClick={play}>
                        <span className="video-cover-title">{title}</span>
                        <span className="video-big-play">▶</span>
                        <span className="video-cover-text">{phase === 'paused' ? 'Continuer' : 'Écouter'}</span>
                    </button>
                )}
                {phase === 'ended' && (
                    <div className="video-cover ended">
                        <span className="video-cover-title">{title}</span>
                        <span className="video-done">✅ Bravo, tu as bien écouté !</span>
                        <button type="button" className="btn" onClick={restart}>🔄 Réécouter</button>
                        {endScreen}
                    </div>
                )}
            </div>

            <div className="video-progress" aria-hidden="true"><span style={{ width: `${pct}%` }} /></div>
            <div className="video-controls">
                {phase === 'playing' ? (
                    <button type="button" className="video-btn main" onClick={pause} aria-label="Pause">⏸</button>
                ) : (
                    <button type="button" className="video-btn main" onClick={play} disabled={phase === 'loading' || phase === 'error' || phase === 'ended'} aria-label="Lecture">▶</button>
                )}
                <button type="button" className="video-btn" onClick={restart} disabled={phase === 'loading' || phase === 'error'} aria-label="Recommencer">⏮</button>
                <span className="video-time">{fmt(time.now)} / {fmt(time.total)}</span>
                <button type="button" className={`video-btn repeat ${repeat > 1 ? 'on' : ''}`} onClick={nextRepeat} aria-label="Répéter">
                    🔁 {repeat > 1 ? `${repeat} fois` : '1 fois'}
                </button>
                <button type="button" className="video-btn" onClick={toggleFullscreen} aria-label="Plein écran">⛶</button>
            </div>
        </div>
    );
}
