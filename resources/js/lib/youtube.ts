/* API YouTube : chargée une seule fois, partagée par le lecteur du Coran et le quiz. */
/* ---------- API YouTube (chargée une seule fois) ---------- */
export interface YTPlayer {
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
export function loadYouTubeApi(): Promise<YTNamespace> {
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
