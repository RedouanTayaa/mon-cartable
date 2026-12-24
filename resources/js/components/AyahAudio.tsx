/*
 * Fait écouter un verset du Coran (récitation de Mishary Al-Afasy, verset par verset).
 * Fichiers MP3 publics : everyayah.com, avec quran.com en secours.
 */
import { useEffect, useRef, useState } from 'react';

const pad = (n: number) => String(n).padStart(3, '0');
export const ayahSources = (sourate: number, verset: number) => [
    `https://everyayah.com/data/Alafasy_128kbps/${pad(sourate)}${pad(verset)}.mp3`,
    `https://verses.quran.com/Alafasy/mp3/${pad(sourate)}${pad(verset)}.mp3`,
];

export default function AyahAudio({ sourate, verset }: { sourate: number; verset: number }) {
    const audio = useRef<HTMLAudioElement>(null);
    const [source, setSource] = useState(0);
    const [state, setState] = useState<'ready' | 'playing' | 'error'>('ready');
    const sources = ayahSources(sourate, verset);

    useEffect(() => {
        setSource(0);
        setState('ready');
    }, [sourate, verset]);

    // la question change ou l'enfant répond : on coupe le son en quittant
    useEffect(() => () => audio.current?.pause(), []);

    function listen() {
        const a = audio.current;
        if (!a) return;
        a.currentTime = 0;
        a.play().catch(() => setState('error'));
    }

    return (
        <div className="excerpt">
            <audio
                ref={audio}
                src={sources[source]}
                preload="auto"
                onPlay={() => setState('playing')}
                onPause={() => setState('ready')}
                onEnded={() => setState('ready')}
                onError={() => (source + 1 < sources.length ? setSource(source + 1) : setState('error'))}
            />
            <button type="button" className={`excerpt-btn ${state}`} onClick={listen} disabled={state === 'error'}>
                <span className="excerpt-icon">{state === 'playing' ? '🎶' : '🎧'}</span>
                <span>{state === 'error' ? 'Audio indisponible (Internet ?)' : state === 'playing' ? 'J’écoute…' : 'Écouter le verset'}</span>
            </button>
        </div>
    );
}
