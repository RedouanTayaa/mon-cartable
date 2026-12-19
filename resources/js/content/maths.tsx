/* MATHÉMATIQUES — calcul, nombres, problèmes et monnaie. */
import { MoneyRow } from '@/components/Money';
import { pick, plural, rand, shuffle, unique } from '@/lib/core';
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

export const maths: Subject = {
    id: 'maths', name: 'Maths', icon: '📙', color: '#F59E0B', lang: 'fr-FR',
    activities: [additions, soustractions, problemes, dizaines, decomposer, additionsMultiples, centaines, monnaieCompter, monnaiePayer],
};
