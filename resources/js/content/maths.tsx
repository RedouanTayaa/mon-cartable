/* MATHÉMATIQUES — calcul, nombres, problèmes et monnaie. */
import Clock from '@/components/Clock';
import { MoneyRow } from '@/components/Money';
import Shape, { SHAPES, type ShapeName } from '@/components/Shape';
import { pick, plural, rand, sample, shuffle, unique } from '@/lib/core';
import type { Activity, Question, Subject } from '@/lib/types';

const OBJETS = ['🍎', '⭐', '🐟', '🍓', '⚽', '🐞', '🌸', '🚗'];

/** n objets à compter (les `gone` derniers sont barrés) */
function Objs({ n, emoji, gone = 0 }: { n: number; emoji: string; gone?: number }) {
    return (
        <div className="objs">
            {Array.from({ length: n }, (_, i) =>
                i >= n - gone ? (
                    <span key={i} className="obj gone"><span>{emoji}</span></span>
                ) : (
                    <span key={i} className="obj">{emoji}</span>
                ),
            )}
        </div>
    );
}

/** 4 réponses proches de la bonne */
function numberChoices(answer: number, max: number) {
    const set = new Set([answer]);
    const near = shuffle([answer - 1, answer + 1, answer - 2, answer + 2]).concat([answer + 10, answer - 10]);
    for (const x of near) {
        if (set.size >= 4) break;
        if (x >= 0 && x <= max) set.add(x);
    }
    while (set.size < 4) set.add(rand(0, max));
    return shuffle([...set]).map((v) => ({ label: v }));
}

/* ---------- Additions ---------- */
function additionQ(a: number, b: number): Question {
    const easy = a + b <= 10; // petits nombres : on montre des objets à compter
    const e = pick(OBJETS);
    return {
        id: `${a}+${b}`, type: 'choice',
        prompt: {
            visual: easy ? (
                <div className="math-visual"><Objs n={a} emoji={e} /><span className="op">+</span><Objs n={b} emoji={e} /></div>
            ) : undefined,
            text: `${a} + ${b} = ?`,
        },
        say: `${a} plus ${b}`,
        choices: numberChoices(a + b, 20), answer: a + b, choiceClass: 'numbers',
        reveal: `${a} + ${b} = ${a + b}`, afterSay: `${a} plus ${b}, égale ${a + b}`,
    };
}

const additions: Activity = {
    id: 'additions', icon: '➕', title: 'Additions', subtitle: 'Jusqu’à 20',
    instruction: { text: 'Calcule et touche le bon résultat.' },
    make: () => unique(8, (i) => {
        if (i < 4) { // les 4 premières : jusqu'à 10, avec des objets
            const a = rand(1, 6);
            return additionQ(a, rand(1, 10 - a));
        }
        const a = rand(5, 12);
        return additionQ(a, rand(2, Math.min(9, 20 - a)));
    }),
    makeFor: (id) => {
        const m = /^(\d+)\+(\d+)$/.exec(id);
        return m ? additionQ(+m[1], +m[2]) : null;
    },
};

/* ---------- Soustractions ---------- */
function subtractionQ(a: number, b: number): Question {
    const easy = a <= 10;
    const e = pick(OBJETS);
    return {
        id: `${a}-${b}`, type: 'choice',
        prompt: {
            visual: easy ? <div className="math-visual"><Objs n={a} emoji={e} gone={b} /></div> : undefined,
            text: `${a} − ${b} = ?`,
        },
        say: `${a} moins ${b}`,
        choices: numberChoices(a - b, 20), answer: a - b, choiceClass: 'numbers',
        reveal: `${a} − ${b} = ${a - b}`, afterSay: `${a} moins ${b}, égale ${a - b}`,
    };
}

const soustractions: Activity = {
    id: 'soustractions', icon: '➖', title: 'Soustractions', subtitle: 'Jusqu’à 20',
    instruction: { text: 'Calcule et touche le bon résultat.' },
    make: () => unique(8, (i) => {
        if (i < 4) {
            const a = rand(3, 10);
            return subtractionQ(a, rand(1, a - 1));
        }
        const a = rand(11, 19);
        return subtractionQ(a, rand(1, a - 10));
    }),
    makeFor: (id) => {
        const m = /^(\d+)-(\d+)$/.exec(id);
        return m && +m[2] <= +m[1] ? subtractionQ(+m[1], +m[2]) : null;
    },
};

/* ---------- Dizaines et unités ---------- */
function tensQ(n: number): Question {
    const T = Math.floor(n / 10);
    const U = n % 10;
    const phrase = `${plural(T, 'dizaine')} et ${plural(U, 'unité')}`;
    return {
        id: String(n), type: 'tens', target: n,
        prompt: { visual: <ColoredNumber n={n} /> },
        say: String(n),
        reveal: `${n} = ${phrase}`,
        afterSay: `${n}, c'est ${phrase}`,
    };
}

/** Chiffres colorés comme en classe : centaines vertes, dizaines bleues, unités rouges */
function ColoredNumber({ n }: { n: number }) {
    const digits = String(n).split('');
    const cls = digits.length === 3 ? ['c', 'd', 'u'] : ['d', 'u'];
    return <span className="num">{digits.map((d, i) => <span key={i} className={cls[i]}>{d}</span>)}</span>;
}

const dizaines: Activity = {
    id: 'dizaines', icon: '🧱', title: 'Dizaines et unités', subtitle: 'Construire un nombre',
    instruction: {
        text: 'Fabrique le nombre avec des barres de dix et des petits cubes.',
        help: 'Une barre = 10 (une dizaine). Un cube = 1 (une unité).',
    },
    make: () => unique(6, () => tensQ(rand(11, 99))),
    makeFor: (id) => {
        const n = Number(id);
        return Number.isInteger(n) && n >= 10 && n <= 99 ? tensQ(n) : null;
    },
};

/* ---------- Centaines, dizaines et unités ---------- */
function hundredsQ(n: number): Question {
    const C = Math.floor(n / 100);
    const T = Math.floor(n / 10) % 10;
    const U = n % 10;
    const phrase = `${plural(C, 'centaine')}, ${plural(T, 'dizaine')} et ${plural(U, 'unité')}`;
    return {
        id: String(n), type: 'tens', target: n, hundreds: true,
        prompt: { visual: <ColoredNumber n={n} /> },
        say: String(n),
        reveal: `${n} = ${phrase}`,
        afterSay: `${n}, c'est ${phrase}`,
    };
}

const centaines: Activity = {
    id: 'centaines', icon: '🏗️', title: 'Les centaines', subtitle: 'Nombres jusqu’à 999',
    instruction: {
        text: 'Fabrique le nombre avec des plaques de cent, des barres de dix et des petits cubes.',
        help: 'Une plaque = 100 (une centaine). Une barre = 10. Un cube = 1.',
    },
    make: () => unique(6, (i) => hundredsQ(i < 3 ? rand(100, 199) : rand(100, 999))),
    makeFor: (id) => {
        const n = Number(id);
        return Number.isInteger(n) && n >= 100 && n <= 999 ? hundredsQ(n) : null;
    },
};

/* ---------- Décomposer : 47 = 40 + ? ---------- */
const PLACE_CLASS = ['u', 'd', 'c']; // 10^0, 10^1, 10^2

/** Question « 347 = 300 + ? + 7 » : `missing` = position du « ? » (0 = le premier morceau) */
function decomposeQ(n: number, missing: number): Question {
    const digits = String(n).split('').map(Number);
    const len = digits.length;
    const values = digits.map((d, i) => d * 10 ** (len - 1 - i)); // 347 → [300, 40, 7]
    const answer = values[missing];
    const power = 10 ** (len - 1 - missing);
    const shown = values.map((v, i) => (i === missing ? '?' : String(v)));
    const id = `${n} = ${shown.join(' + ')}`;

    // pièges : le chiffre seul (4 au lieu de 40), la valeur ×10, ±1 rang
    const digit = answer / power;
    const set = new Set<number>([answer]);
    for (const x of shuffle([digit, answer * 10, answer + power, answer - power])) {
        if (set.size >= 4) break;
        if (x > 0 && x !== answer && x < 1000) set.add(x);
    }
    while (set.size < 4) set.add(rand(1, 9) * power);

    return {
        id, type: 'choice',
        prompt: {
            visual: (
                <div className="decompose">
                    <ColoredNumber n={n} />
                    <span className="op">=</span>
                    {values.map((v, i) => (
                        <span key={i} className="decompose-part">
                            {i > 0 && <span className="op">+</span>}
                            {i === missing
                                ? <span className="decompose-hole">?</span>
                                : <span className={`decompose-val ${PLACE_CLASS[len - 1 - i]}`}>{v}</span>}
                        </span>
                    ))}
                </div>
            ),
        },
        say: `${n} égale ${shown.map((x) => (x === '?' ? 'combien' : x)).join(' plus ')} ?`,
        choices: shuffle([...set]).map((v) => ({ label: v })),
        answer, choiceClass: 'numbers',
        reveal: `${n} = ${values.join(' + ')}`,
        afterSay: `${n} égale ${values.join(' plus ')}`,
    };
}

/** Un nombre dont aucun chiffre n'est 0 (sinon « 40 = 40 + 0 ») */
function numberWithoutZero(min: number, max: number) {
    let n: number;
    do { n = rand(min, max); } while (String(n).includes('0'));
    return n;
}

const decomposer: Activity = {
    id: 'decomposer', icon: '✂️', title: 'Décomposer', subtitle: '47 = 40 + 7',
    instruction: {
        text: 'Trouve le nombre qui manque.',
        help: 'Chaque chiffre a une valeur : dans 47, le 4 vaut 40 et le 7 vaut 7.',
    },
    make: () => unique(8, (i) => {
        const n = i < 5 ? numberWithoutZero(11, 99) : numberWithoutZero(111, 999);
        return decomposeQ(n, rand(0, String(n).length - 1));
    }),
    makeFor: (id) => {
        const m = /^(\d+) = (.+)$/.exec(id);
        if (!m) return null;
        const n = Number(m[1]);
        const missing = m[2].split(' + ').indexOf('?');
        const q = missing >= 0 && n >= 11 && n <= 999 ? decomposeQ(n, missing) : null;
        return q && q.id === id ? q : null;
    },
};

/* ---------- Plusieurs additions : 7 = 3 + 4, 34 = 10 + 10 + 10 + 4 ---------- */
function composeQ(n: number): Question {
    if (n <= 10) {
        // les « maisons des nombres » : deux nombres
        return {
            id: String(n), type: 'compose', target: n, count: 2,
            parts: Array.from({ length: n - 1 }, (_, i) => i + 1),
            prompt: { emoji: '🏠' },
            say: `Trouve deux nombres qui font ${n}`,
        };
    }
    return {
        id: String(n), type: 'compose', target: n,
        parts: [10, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        prompt: { emoji: '🧮' },
        say: `Écris ${n} avec des additions`,
    };
}

const additionsMultiples: Activity = {
    id: 'plusieurs-additions', icon: '🧮', title: 'Plusieurs additions', subtitle: '34 = 10 + 10 + 10 + 4',
    instruction: {
        text: 'Touche des nombres pour fabriquer le nombre demandé avec des additions.',
        help: 'Il y a plusieurs bonnes réponses ! Le bouton « Effacer » enlève le dernier nombre.',
    },
    make: () => unique(6, (i) => composeQ(i < 3 ? rand(4, 10) : rand(21, 49))),
    makeFor: (id) => {
        const n = Number(id);
        return Number.isInteger(n) && ((n >= 2 && n <= 10) || (n >= 11 && n <= 99)) ? composeQ(n) : null;
    },
};

/* =========================================================================
   PROBLÈMES — additions et soustractions racontées
   ========================================================================= */
type Perso = { nom: string; il: 'il' | 'elle' };
const PERSOS: Perso[] = [
    { nom: 'Adam', il: 'il' }, { nom: 'Lina', il: 'elle' }, { nom: 'Yanis', il: 'il' }, { nom: 'Inès', il: 'elle' },
    { nom: 'Sami', il: 'il' }, { nom: 'Nour', il: 'elle' }, { nom: 'Rayan', il: 'il' }, { nom: 'Salma', il: 'elle' },
];
const majuscule = (s: string) => s[0].toUpperCase() + s.slice(1);

/**
 * Un modèle de problème. Les nombres sont choisis au hasard (au moins 2 de chaque côté,
 * pour que les phrases restent au pluriel).
 *   texte   : l'énoncé (lu à voix haute, l'enfant de CP ne lit pas encore tout seul)
 *   reponse : la phrase-réponse, lue après la bonne réponse
 */
interface Modele {
    id: string;
    op: '+' | '-';
    e: string;
    texte: (a: number, b: number, p: Perso) => string;
    reponse: (r: number, p: Perso) => string;
}

const MODELES: Modele[] = [
    // ---- additions : on ajoute, on réunit
    {
        id: 'billes', op: '+', e: '🔵',
        texte: (a, b, p) => `${p.nom} a ${a} billes. Son copain lui en donne ${b}. Combien de billes a-t-${p.il} maintenant ?`,
        reponse: (r, p) => `${p.nom} a maintenant ${r} billes.`,
    },
    {
        id: 'pommes', op: '+', e: '🍎',
        texte: (a, b) => `Dans le panier, il y a ${a} pommes. Maman en ajoute ${b}. Combien y a-t-il de pommes maintenant ?`,
        reponse: (r) => `Il y a ${r} pommes dans le panier.`,
    },
    {
        id: 'tirelire', op: '+', e: '🪙',
        texte: (a, b, p) => `${p.nom} a ${a} euros dans sa tirelire. Sa grand-mère lui donne ${b} euros. Combien d’euros a-t-${p.il} maintenant ?`,
        reponse: (r, p) => `${p.nom} a maintenant ${r} euros.`,
    },
    {
        id: 'achats', op: '+', e: '🪙',
        texte: (a, b) => `Un ballon coûte ${a} euros et un livre coûte ${b} euros. Combien faut-il payer pour les deux ?`,
        reponse: (r) => `Il faut payer ${r} euros.`,
    },
    {
        id: 'poissons', op: '+', e: '🐟',
        texte: (a, b) => `Il y a ${a} poissons dans l’aquarium. Papa en met ${b} de plus. Combien y a-t-il de poissons ?`,
        reponse: (r) => `Il y a ${r} poissons dans l’aquarium.`,
    },
    // ---- soustractions : on enlève, on perd, on dépense
    {
        id: 'oiseaux', op: '-', e: '🐦',
        texte: (a, b) => `Il y a ${a} oiseaux sur l’arbre. ${b} oiseaux s’envolent. Combien d’oiseaux reste-t-il sur l’arbre ?`,
        reponse: (r) => `Il reste ${r} oiseaux sur l’arbre.`,
    },
    {
        id: 'bonbons', op: '-', e: '🍬',
        texte: (a, b, p) => `${p.nom} a ${a} bonbons. ${majuscule(p.il)} en mange ${b}. Combien de bonbons lui reste-t-il ?`,
        reponse: (r, p) => `Il reste ${r} bonbons à ${p.nom}.`,
    },
    {
        id: 'glace', op: '-', e: '🪙',
        texte: (a, b, p) => `${p.nom} a ${a} euros. ${majuscule(p.il)} achète une glace à ${b} euros. Combien d’euros lui reste-t-il ?`,
        reponse: (r, p) => `Il reste ${r} euros à ${p.nom}.`,
    },
    {
        id: 'ballons', op: '-', e: '🎈',
        texte: (a, b) => `Il y a ${a} ballons à la fête. ${b} ballons éclatent. Combien de ballons reste-t-il ?`,
        reponse: (r) => `Il reste ${r} ballons.`,
    },
    {
        id: 'livres', op: '-', e: '📚',
        texte: (a, b, p) => `Sur l’étagère, il y a ${a} livres. ${p.nom} en prend ${b}. Combien de livres reste-t-il sur l’étagère ?`,
        reponse: (r) => `Il reste ${r} livres sur l’étagère.`,
    },
];

function problemeQ(m: Modele, a: number, b: number): Question {
    const p = pick(PERSOS);
    const r = m.op === '+' ? a + b : a - b;
    const signe = m.op === '+' ? '+' : '−';
    const texte = m.texte(a, b, p);
    // petits nombres : on dessine la situation (les objets enlevés sont barrés)
    const small = m.op === '+' ? r <= 10 : a <= 10;
    return {
        id: `${m.id} ${a}${m.op}${b}`, type: 'choice',
        prompt: {
            visual: (
                <div className="probleme">
                    {small && (m.op === '+'
                        ? <div className="math-visual"><Objs n={a} emoji={m.e} /><Objs n={b} emoji={m.e} /></div>
                        : <div className="math-visual"><Objs n={a} emoji={m.e} gone={b} /></div>)}
                    <p className="probleme-texte">{texte}</p>
                </div>
            ),
        },
        say: texte,
        choices: numberChoices(r, 30), answer: r, choiceClass: 'numbers',
        reveal: `${a} ${signe} ${b} = ${r}`,
        explain: m.op === '+' ? `On ajoute : ${a} + ${b} = ${r}.` : `On enlève : ${a} − ${b} = ${r}.`,
        afterSay: m.reponse(r, p),
    };
}

const problemes: Activity = {
    id: 'problemes', icon: '🧠', title: 'Les problèmes', subtitle: 'On ajoute ou on enlève ?',
    instruction: {
        text: 'Écoute bien l’histoire. Faut-il ajouter ou enlever ? Touche le bon résultat.',
        help: 'Le bouton 🔊 relit l’histoire.',
    },
    // 4 additions et 4 soustractions, les premières avec des petits nombres dessinés
    make: () => {
        // des histoires différentes à chaque question
        const plus = shuffle(MODELES.filter((x) => x.op === '+'));
        const moins = shuffle(MODELES.filter((x) => x.op === '-'));
        return shuffle(unique(8, (i) => {
            const easy = i < 4;
            const liste = i % 2 === 0 ? plus : moins;
            const m = liste[Math.floor(i / 2) % liste.length];
            if (m.op === '+') {
                const a = easy ? rand(2, 6) : rand(5, 12);
                const b = easy ? rand(2, 10 - a) : rand(2, Math.min(8, 20 - a));
                return problemeQ(m, a, b);
            }
            const a = easy ? rand(5, 10) : rand(11, 20);
            const b = rand(2, a - 2);
            return problemeQ(m, a, b);
        }));
    },
    makeFor: (id) => {
        const match = /^(\S+) (\d+)([+-])(\d+)$/.exec(id);
        const m = match && MODELES.find((x) => x.id === match[1] && x.op === match[3]);
        return match && m ? problemeQ(m, +match[2], +match[4]) : null;
    },
};

/* =========================================================================
   MONNAIE — compter l'argent, payer un prix exact (euros)
   ========================================================================= */
const euros = (list: number[]) => [...list].sort((a, b) => b - a);

/* ---------- Combien d'argent ? ---------- */
function compterQ(values: number[]): Question {
    const list = euros(values);
    const total = list.reduce((s, v) => s + v, 0);
    return {
        id: `compter ${list.join('+')}`, type: 'choice',
        prompt: { visual: <MoneyRow values={list} /> },
        choices: numberChoices(total, 60).map((c) => ({ label: `${c.label} €`, value: c.label })),
        answer: total, choiceClass: 'numbers',
        reveal: `${list.map((v) => `${v} €`).join(' + ')} = ${total} €`,
        afterSay: `Il y a ${total} euros.`,
    };
}

const monnaieCompter: Activity = {
    id: 'monnaie-compter', icon: '💶', title: 'Compter l’argent', subtitle: 'Billets et pièces en euros',
    instruction: {
        text: 'Combien d’argent y a-t-il ? Compte les billets et les pièces.',
        help: 'Commence par les billets, puis ajoute les pièces.',
    },
    make: () => unique(8, (i) => {
        // d'abord de petites sommes (jusqu'à 20 €), puis jusqu'à 50 €
        const max = i < 4 ? 20 : 50;
        const den = i < 4 ? [1, 2, 5, 10] : [1, 2, 5, 10, 20];
        let values: number[];
        do {
            values = Array.from({ length: rand(2, i < 4 ? 4 : 5) }, () => pick(den));
        } while (values.reduce((s, v) => s + v, 0) > max);
        return compterQ(values);
    }),
    makeFor: (id) => {
        const m = /^compter ([\d+]+)$/.exec(id);
        return m ? compterQ(m[1].split('+').map(Number)) : null;
    },
};

/* ---------- Je paie ---------- */
const ACHATS = [
    { e: '🧸', nom: 'un ours en peluche' }, { e: '📚', nom: 'un livre' }, { e: '⚽', nom: 'un ballon' },
    { e: '🍦', nom: 'une glace' }, { e: '🪁', nom: 'un cerf-volant' }, { e: '🖍️', nom: 'des crayons' },
    { e: '🚗', nom: 'une petite voiture' }, { e: '🎨', nom: 'une boîte de peinture' }, { e: '🧩', nom: 'un puzzle' },
];

function payerQ(wallet: number[], price: number): Question {
    const list = euros(wallet);
    const achat = pick(ACHATS);
    const say = `Tu veux acheter ${achat.nom} à ${price} euros. Donne juste ce qu'il faut.`;
    return {
        id: `payer ${price} avec ${list.join('+')}`, type: 'pay',
        prompt: {
            visual: (
                <div className="price-tag">
                    <span className="price-emoji">{achat.e}</span>
                    <span className="price-label">{price} €</span>
                </div>
            ),
        },
        say, wallet: list, price,
    };
}

/** Un porte-monnaie (billets + pièces) et un prix qu'on peut payer exactement avec */
function nouveauPorteMonnaie(): { wallet: number[]; price: number } {
    for (;;) {
        const wallet = [pick([5, 10, 10, 20])];
        if (Math.random() < 0.5) wallet.push(pick([5, 10]));
        for (let k = rand(1, 3); k > 0; k--) wallet.push(2);
        for (let k = rand(1, 3); k > 0; k--) wallet.push(1);
        // le prix = une partie de l'argent du porte-monnaie (donc on peut toujours payer pile)
        const part = wallet.filter(() => Math.random() < 0.6);
        const price = part.reduce((s, v) => s + v, 0);
        if (part.length >= 2 && price >= 3) return { wallet, price };
    }
}

const monnaiePayer: Activity = {
    id: 'monnaie-payer', icon: '🛍️', title: 'Je paie', subtitle: 'Donner le prix exact',
    instruction: {
        text: 'Touche les billets et les pièces pour payer le prix exact, puis touche « Payer ».',
        help: 'Tu t’es trompé ? Touche l’argent dans « Je donne » pour le reprendre.',
    },
    make: () => unique(6, () => {
        const { wallet, price } = nouveauPorteMonnaie();
        return payerQ(wallet, price);
    }),
    makeFor: (id) => {
        const m = /^payer (\d+) avec ([\d+]+)$/.exec(id);
        return m ? payerQ(m[2].split('+').map(Number), +m[1]) : null;
    },
};

/* =========================================================================
   L'HEURE — heures pleines et demies
   ========================================================================= */
const heureTexte = (h: number, m: number) => (m === 30 ? `${h} h 30` : `${h} h`);
const heureDite = (h: number, m: number) =>
    `${h} heure${h > 1 ? 's' : ''}${m === 30 ? ' et demie' : ''}`;

function heureQ(h: number, m: number): Question | null {
    if (h < 1 || h > 12 || (m !== 0 && m !== 30)) return null;
    const juste = heureTexte(h, m);
    const suivante = (h % 12) + 1;
    const precedente = ((h + 10) % 12) + 1;
    // pièges : l'heure d'à côté, l'autre moitié, et confondre les deux aiguilles
    const pieges = m === 0
        ? [heureTexte(suivante, 0), heureTexte(precedente, 0), heureTexte(h, 30), heureTexte(12, 0)]
        : [heureTexte(suivante, 30), heureTexte(h, 0), heureTexte(suivante, 0), heureTexte(6, 0)];
    const set = new Set([juste]);
    for (const x of shuffle(pieges)) if (set.size < 4) set.add(x);
    return {
        id: `${h}:${m}`, type: 'choice',
        prompt: { visual: <Clock h={h} m={m} /> },
        choices: shuffle([...set]).map((label) => ({ label })), answer: juste, choiceClass: 'calendar',
        reveal: `Il est ${heureDite(h, m)}.`,
        explain: m === 0
            ? `La grande aiguille (bleue) est sur le 12 : c'est une heure pile. La petite (rouge) montre le ${h}.`
            : `La grande aiguille (bleue) est sur le 6 : c'est « et demie ». La petite (rouge) est entre le ${h} et le ${suivante}.`,
        afterSay: `Il est ${heureDite(h, m)}.`,
    };
}

const heure: Activity = {
    id: 'heure', icon: '🕐', title: 'L’heure', subtitle: 'Heures pleines et demies',
    instruction: {
        text: 'Quelle heure est-il ? Regarde bien les deux aiguilles.',
        help: 'Petite aiguille rouge = les heures. Grande aiguille bleue = les minutes.',
    },
    // d'abord des heures pleines, puis des demies
    make: () => unique(8, (i) => heureQ(rand(1, 12), i < 5 ? 0 : 30)!),
    makeFor: (id) => {
        const [h, m] = id.split(':').map(Number);
        return heureQ(h, m);
    },
};

/* =========================================================================
   COMPARER — <, > ou =
   ========================================================================= */
function comparerQ(a: number, b: number): Question {
    const signe = a < b ? '<' : a > b ? '>' : '=';
    const mot = a < b ? 'plus petit que' : a > b ? 'plus grand que' : 'égal à';
    return {
        id: `${a}?${b}`, type: 'choice',
        prompt: {
            visual: (
                <div className="compare">
                    <span className="num">{a}</span>
                    <span className="decompose-hole">?</span>
                    <span className="num">{b}</span>
                </div>
            ),
        },
        choices: ['<', '>', '='].map((label) => ({ label })), answer: signe, choiceClass: 'numbers',
        reveal: `${a} ${signe} ${b}`,
        explain: signe === '='
            ? `Les deux nombres sont pareils : ${a} = ${b}.`
            : `${a} est ${mot} ${b}. La pointe du signe montre le plus petit nombre.`,
        afterSay: `${a} est ${mot} ${b}.`,
    };
}

const comparer: Activity = {
    id: 'comparer', icon: '⚖️', title: 'Comparer', subtitle: '<, > ou =',
    instruction: {
        text: 'Quel signe faut-il mettre entre les deux nombres ?',
        help: '< veut dire « plus petit que », > veut dire « plus grand que », = veut dire « égal ».',
    },
    make: () => unique(8, (i) => {
        const max = i < 4 ? 20 : 99;
        const a = rand(0, max);
        // une fois sur six, les deux nombres sont égaux ; sinon souvent des nombres proches (34 et 43…)
        if (Math.random() < 1 / 6) return comparerQ(a, a);
        const inverse = a >= 10 ? Number(String(a).split('').reverse().join('')) : -1;
        const b = inverse !== a && inverse >= 0 && inverse <= max && Math.random() < 0.4 ? inverse : rand(0, max);
        return comparerQ(a, b);
    }),
    makeFor: (id) => {
        const m = /^(\d+)\?(\d+)$/.exec(id);
        return m ? comparerQ(+m[1], +m[2]) : null;
    },
};

/* =========================================================================
   LES SUITES — compléter 2, 4, 6, ?
   ========================================================================= */
function suiteQ(start: number, step: number, missing: number): Question | null {
    const list = Array.from({ length: 5 }, (_, i) => start + i * step);
    if (missing < 0 || missing > 4 || list.some((x) => x < 0 || x > 100)) return null;
    const answer = list[missing];
    return {
        id: `${start},${step},${missing}`, type: 'choice',
        prompt: {
            visual: (
                <div className="suite">
                    {list.map((x, i) => (i === missing
                        ? <span key={i} className="decompose-hole">?</span>
                        : <span key={i} className="suite-num">{x}</span>))}
                </div>
            ),
        },
        choices: numberChoices(answer, 100), answer, choiceClass: 'numbers',
        reveal: list.join(', '),
        explain: step > 0 ? `On ajoute ${step} à chaque fois.` : `On enlève ${-step} à chaque fois.`,
        afterSay: list.join(', '),
    };
}

const suites: Activity = {
    id: 'suites', icon: '🔢', title: 'Les suites', subtitle: '2, 4, 6, ?',
    instruction: { text: 'Trouve le nombre qui manque dans la suite.', help: 'Regarde de combien on avance à chaque fois.' },
    make: () => unique(8, (i) => {
        // d'abord de 1 en 1 ou de 2 en 2, puis de 5 en 5 / 10 en 10, puis à l'envers
        const step = i < 3 ? pick([1, 2]) : i < 6 ? pick([2, 5, 10]) : pick([-1, -2, -10]);
        const span = 4 * Math.abs(step); // écart entre le premier et le dernier nombre
        const start = step > 0 ? rand(0, Math.min(50, 100 - span)) : rand(span, Math.min(100, span + 50));
        return suiteQ(start, step, rand(1, 4))!;
    }),
    makeFor: (id) => {
        const [a, b, c] = id.split(',').map(Number);
        return suiteQ(a, b, c);
    },
};

/* =========================================================================
   FORMES ET POSITIONS — rond, carré, triangle, rectangle ; gauche / droite
   ========================================================================= */
const COULEURS_FORMES = ['#3B82F6', '#EF4444', '#22C55E', '#F59E0B', '#A855F7'];

function formeQ(name: ShapeName): Question {
    return {
        id: `forme : ${name}`, type: 'choice',
        prompt: { emoji: '👆' }, say: `Touche le ${name}.`,
        choices: shuffle(SHAPES).map((x) => ({ label: <Shape name={x} color={pick(COULEURS_FORMES)} />, value: x })),
        answer: name, choiceClass: 'emojis',
        reveal: `le ${name}`,
        explain: {
            rond: 'Le rond n’a pas de coin.',
            carré: 'Le carré a 4 côtés tous pareils.',
            triangle: 'Le triangle a 3 côtés et 3 coins.',
            rectangle: 'Le rectangle a 4 côtés : 2 longs et 2 courts.',
        }[name],
        afterSay: `C'est le ${name}.`,
    };
}

const RANGEES = [
    { e: ['🐱', '🐶', '🐰'], n: ['le chat', 'le chien', 'le lapin'] },
    { e: ['🍎', '🍌', '🍓'], n: ['la pomme', 'la banane', 'la fraise'] },
    { e: ['🚗', '🚲', '🚌'], n: ['la voiture', 'le vélo', 'le bus'] },
    { e: ['⚽', '🧸', '🎈'], n: ['le ballon', 'l’ours en peluche', 'le ballon de fête'] },
];

function positionQ(row: number, cote: 'gauche' | 'droite'): Question | null {
    const r = RANGEES[row];
    if (!r) return null;
    const answer = cote === 'gauche' ? 0 : 2;
    const question = `Qui est à ${cote} de ${r.n[1]} ?`;
    return {
        id: `position : ${row} ${cote}`, type: 'choice',
        prompt: { visual: <div className="rangee">{r.e.map((e, i) => <span key={i}>{e}</span>)}</div>, text: question },
        say: question,
        choices: r.e.map((label, i) => ({ label, value: i })), answer, choiceClass: 'emojis',
        explain: cote === 'gauche' ? '🤚 La gauche, c’est le côté de ta main gauche.' : 'La droite, c’est le côté de ta main droite. ✋',
        afterSay: `${r.n[answer]} est à ${cote} de ${r.n[1]}.`,
    };
}

const formes: Activity = {
    id: 'formes', icon: '🔷', title: 'Formes et positions', subtitle: 'Carré, rond… gauche, droite',
    instruction: { text: 'Écoute bien et touche la bonne réponse.' },
    make: () => shuffle([
        ...sample(SHAPES, 4).map(formeQ),
        ...sample([0, 1, 2, 3], 4).map((row, i) => positionQ(row, i % 2 === 0 ? 'gauche' : 'droite')!),
    ]),
    makeFor: (id) => {
        const [kind, rest] = id.split(' : ');
        if (kind === 'forme' && SHAPES.includes(rest as ShapeName)) return formeQ(rest as ShapeName);
        if (kind === 'position') {
            const [row, cote] = rest.split(' ');
            return cote === 'gauche' || cote === 'droite' ? positionQ(+row, cote) : null;
        }
        return null;
    },
};

/* =========================================================================
   RENDRE LA MONNAIE — « Je paie avec 10 €, ça coûte 7 €, combien on me rend ? »
   ========================================================================= */
function rendreQ(paye: number, prix: number): Question | null {
    if (prix <= 0 || prix >= paye || ![5, 10, 20, 50].includes(paye)) return null;
    const rendu = paye - prix;
    const achat = pick(ACHATS);
    const texte = `Tu achètes ${achat.nom} à ${prix} euros. Tu donnes un billet de ${paye} euros. Combien le marchand te rend-il ?`;
    return {
        id: `${paye}-${prix}`, type: 'choice',
        prompt: {
            visual: (
                <div className="rendre">
                    <div className="price-tag"><span className="price-emoji">{achat.e}</span><span className="price-label">{prix} €</span></div>
                    <span className="op">←</span>
                    <MoneyRow values={[paye]} />
                </div>
            ),
            text: `Tu donnes ${paye} €. Combien te rend-on ?`,
        },
        say: texte,
        choices: numberChoices(rendu, paye).map((c) => ({ label: `${c.label} €`, value: c.label })),
        answer: rendu, choiceClass: 'numbers',
        reveal: `${paye} − ${prix} = ${rendu} €`,
        explain: `On enlève le prix de ce qu'on donne : ${paye} − ${prix} = ${rendu}. Le marchand rend ${rendu} €.`,
        afterSay: `Le marchand te rend ${rendu} euros.`,
    };
}

const rendre: Activity = {
    id: 'monnaie-rendre', icon: '🔙', title: 'Rendre la monnaie', subtitle: 'Combien me rend-on ?',
    instruction: { text: 'Écoute l’histoire : combien le marchand doit-il te rendre ?', help: 'On enlève le prix de l’argent donné.' },
    make: () => unique(6, (i) => {
        const paye = i < 3 ? pick([5, 10]) : pick([10, 20]);
        return rendreQ(paye, rand(1, paye - 1))!;
    }),
    makeFor: (id) => {
        const [a, b] = id.split('-').map(Number);
        return rendreQ(a, b);
    },
};

export const maths: Subject = {
    id: 'maths', name: 'Maths', icon: '📙', color: '#F59E0B', lang: 'fr-FR',
    activities: [additions, soustractions, problemes, comparer, suites, dizaines, decomposer, additionsMultiples, centaines, heure, formes, monnaieCompter, monnaiePayer, rendre],
};
