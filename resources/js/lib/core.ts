/* Outils, voix (synthèse vocale du navigateur), sons et encouragements. */

/* ---------- Hasard ---------- */
export function shuffle<T>(list: readonly T[]): T[] {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/** Mélange en évitant de retomber sur l'ordre de départ */
export function shuffleDifferent<T>(list: readonly T[]): T[] {
    if (list.length < 2 || new Set(list).size < 2) return list.slice();
    let s: T[];
    do {
        s = shuffle(list);
    } while (s.every((x, i) => x === list[i]));
    return s;
}

export const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const sample = <T>(list: readonly T[], n: number): T[] => shuffle(list).slice(0, n);
export const rand = (min: number, max: number): number => min + Math.floor(Math.random() * (max - min + 1));
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Génère n éléments différents (selon leur `id`) */
export function unique<T extends { id: string }>(n: number, make: (i: number) => T): T[] {
    const seen = new Set<string>();
    const out: T[] = [];
    for (let tries = 0; out.length < n && tries < 500; tries++) {
        const q = make(out.length);
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        out.push(q);
    }
    return out;
}

export const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/* ---------- Langues ---------- */
export const isArabic = (lang?: string) => !!lang && lang.slice(0, 2) === 'ar';
export const langClass = (lang?: string) => (isArabic(lang) ? 'ar' : '');
export const dirOf = (lang?: string): 'rtl' | 'ltr' => (isArabic(lang) ? 'rtl' : 'ltr');

/** Relance l'animation « tremblement » sur un élément */
export function shake(node: HTMLElement | null | undefined) {
    if (!node) return;
    node.classList.remove('shake');
    void node.offsetWidth;
    node.classList.add('shake');
}

/* ---------- Voix ---------- */
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

/** Voix « fantaisie » ou robotiques livrées avec macOS/iOS : à éviter pour apprendre */
const NOVELTY = new RegExp(
    '^(Albert|Bahh|Bad News|Mauvaises nouvelles|Bells|Cloches|Boing|Bubbles|Bulles|Cellos|Violoncelles|Fred|'
        + 'Good News|Bonnes nouvelles|Jester|Bouffon|Junior|Kathy|Organ|Orgue|Ralph|Superstar|Trinoids|Trinoïdes|'
        + 'Whisper|Murmure|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\\b',
    'i',
);

/** Voix naturelles connues, par langue (macOS, iOS, Chrome) */
const PREFERRED: Record<string, RegExp> = {
    en: /^(Daniel|Kate|Serena|Arthur|Martha|Oliver|Stephanie|Samantha|Google UK English)/i,
    fr: /^(Thomas|Audrey|Aurélie|Amélie|Marie|Google français)/i,
    ar: /^(Majed|Maged|Tarik|Laila|Mariam|Hoda|Naayf)/i,
};

let generation = 0; // chaque nouvelle phrase (sans `queue`) annule celles en attente

export const speech = {
    supported: !!synth,
    voices: [] as SpeechSynthesisVoice[],
    unlocked: false,
    /** Résolue quand la liste des voix est disponible (Chrome la fournit avec un temps de retard) */
    ready: Promise.resolve() as Promise<void>,

    init() {
        if (!synth) return;
        this.ready = new Promise((resolve) => {
            const load = () => {
                this.voices = synth.getVoices();
                if (this.voices.length) resolve();
            };
            load();
            synth.onvoiceschanged = load;
            setTimeout(resolve, 2000); // pas de voix du tout : on n'attend pas indéfiniment
        });
    },

    /** iOS n'autorise la voix qu'après un premier toucher de l'écran */
    unlock() {
        if (!synth || this.unlocked) return;
        this.unlocked = true;
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        synth.speak(u);
    },

    /** Meilleure voix pour une langue : la bonne région, une voix naturelle, de préférence installée */
    voiceFor(lang: string): SpeechSynthesisVoice | null {
        const norm = (x: string) => x.replace('_', '-').toLowerCase();
        const want = norm(lang);
        const base = want.slice(0, 2);
        const candidates = this.voices.filter((v) => norm(v.lang).startsWith(base));
        const score = (v: SpeechSynthesisVoice) =>
            (norm(v.lang) === want ? 8 : 0)
            + (NOVELTY.test(v.name) ? -20 : 0)
            + (/premium|enhanced|amélior/i.test(v.name) ? 6 : 0)
            + (/natural|neural/i.test(v.name) ? 6 : 0) // voix « naturelles » de Microsoft Edge (Windows)
            + (PREFERRED[base]?.test(v.name) ? 4 : 0)
            + (v.localService ? 1 : 0);
        return candidates.sort((a, b) => score(b) - score(a))[0] ?? null;
    },

    hasVoice(lang: string) {
        return !!this.voiceFor(lang);
    },

    /** Lit un texte. queue = true : attend la fin de la phrase en cours au lieu de la couper. */
    say(text: string | undefined, lang = 'fr-FR', opts: { queue?: boolean; rate?: number } = {}): Promise<void> {
        if (!synth || !text) return Promise.resolve();
        if (!opts.queue) {
            generation++;
            synth.cancel();
        }
        const mine = generation;
        return this.ready.then(
            () =>
                new Promise<void>((resolve) => {
                    if (mine !== generation) return resolve(); // remplacée entre-temps
                    const u = new SpeechSynthesisUtterance(text);
                    u.lang = lang;
                    // on choisit la voix au dernier moment, une fois la liste chargée :
                    // sans voix explicite, Chrome lit avec la voix du système (français → accent)
                    const v = this.voiceFor(lang);
                    if (v) u.voice = v;
                    u.rate = opts.rate ?? (isArabic(lang) ? 0.75 : 0.85);
                    u.pitch = 1.05;
                    u.onend = () => resolve();
                    u.onerror = () => resolve();
                    // petit délai : Chrome ignore parfois un speak() juste après cancel()
                    setTimeout(() => (mine === generation ? synth.speak(u) : resolve()), 60);
                }),
        );
    },

    stop() {
        generation++;
        synth?.cancel();
    },
};

/* ---------- Sons (générés, aucun fichier audio) ---------- */
let audio: AudioContext | null = null;

export const sounds = {
    ensure(): AudioContext | null {
        if (!audio) {
            const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
            if (!AC) return null;
            audio = new AC();
        }
        if (audio.state === 'suspended') void audio.resume();
        return audio;
    },
    tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.16) {
        const ctx = this.ensure();
        if (!ctx) return;
        const t0 = ctx.currentTime + start;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
    },
    good() {
        [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, i * 0.09, 0.25, 'triangle'));
    },
    bad() {
        this.tone(220, 0, 0.18, 'sawtooth', 0.06);
        this.tone(180, 0.15, 0.25, 'sawtooth', 0.06);
    },
    tap() {
        this.tone(880, 0, 0.07, 'sine', 0.08);
    },
    win() {
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.12, 0.3, 'triangle'));
    },
};

/* ---------- Encouragements ---------- */
const PHRASES: Record<string, { praise: string[]; retry: string[] }> = {
    fr: {
        praise: ['Bravo !', 'Super !', 'Génial !', 'Très bien !', 'Excellent !'],
        retry: ['Essaie encore !', 'Presque ! Encore une fois.', 'Regarde bien !'],
    },
    ar: {
        praise: ['أَحْسَنْتَ!', 'مُمْتَازٌ!', 'رَائِعٌ!', 'جَيِّدٌ جِدًّا!'],
        retry: ['حَاوِلْ مَرَّةً أُخْرَى!', 'اِنْتَبِهْ جَيِّدًا!'],
    },
    en: {
        praise: ['Well done!', 'Great!', 'Super!', 'Good job!', 'Excellent!'],
        retry: ['Try again!', 'Almost! Try again.'],
    },
};
export const phrasesFor = (lang: string) => PHRASES[lang.slice(0, 2)] ?? PHRASES.fr;

/* ---------- Adresses des pages ---------- */
export const url = {
    profiles: () => '/',
    home: (p: number) => `/profils/${p}`,
    subject: (p: number, s: string) => `/profils/${p}/${s}`,
    activity: (p: number, s: string, a: string) => `/profils/${p}/${s}/${a}`,
    progress: (p: number) => `/profils/${p}/suivi`,
    badges: (p: number) => `/profils/${p}/badges`,
    coran: (p: number) => `/profils/${p}/coran`,
    sourate: (p: number, s: string) => `/profils/${p}/coran/${s}`,
    results: (p: number) => `/profils/${p}/resultats`,
};
