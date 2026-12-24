/* ANGLAIS — vocabulaire par thème + petites phrases pour décrire une image. */
import { pick, sample, shuffle, unique } from '@/lib/core';
import type { Activity, Question, Subject } from '@/lib/types';
import { calendarActivities } from './calendar';

/** Un thème = un exercice. Mots : [anglais, image] */
const THEMES: { id: string; icon: string; title: string; subtitle: string; words: [string, string][] }[] = [
    {
        id: 'animals', icon: '🐶', title: 'Animals', subtitle: 'Les animaux',
        words: [['cat', '🐱'], ['dog', '🐶'], ['bird', '🐦'], ['fish', '🐟'], ['cow', '🐮'], ['horse', '🐴'],
            ['rabbit', '🐰'], ['duck', '🦆'], ['lion', '🦁'], ['elephant', '🐘'], ['frog', '🐸'], ['monkey', '🐵']],
    },
    {
        id: 'colours', icon: '🎨', title: 'Colours', subtitle: 'Les couleurs',
        words: [['red', '🔴'], ['blue', '🔵'], ['green', '🟢'], ['yellow', '🟡'], ['black', '⚫'],
            ['white', '⚪'], ['orange', '🟠'], ['purple', '🟣'], ['brown', '🟤']],
    },
    {
        id: 'numbers', icon: '🔢', title: 'Numbers', subtitle: 'Les nombres',
        words: [['one', '1'], ['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'],
            ['six', '6'], ['seven', '7'], ['eight', '8'], ['nine', '9'], ['ten', '10']],
    },
    {
        id: 'food', icon: '🍎', title: 'Food', subtitle: 'La nourriture',
        words: [['apple', '🍎'], ['banana', '🍌'], ['orange', '🍊'], ['strawberry', '🍓'], ['grapes', '🍇'],
            ['milk', '🥛'], ['bread', '🍞'], ['cake', '🎂'], ['egg', '🥚'], ['carrot', '🥕']],
    },
    {
        id: 'things', icon: '🎒', title: 'School & home', subtitle: 'L’école et la maison',
        words: [['book', '📖'], ['pencil', '✏️'], ['bag', '🎒'], ['ball', '⚽'], ['car', '🚗'],
            ['house', '🏠'], ['sun', '☀️'], ['tree', '🌳'], ['flower', '🌸'], ['chair', '🪑']],
    },
    {
        id: 'body', icon: '✋', title: 'My body', subtitle: 'Le corps',
        words: [['hand', '✋'], ['eye', '👁️'], ['nose', '👃'], ['ear', '👂'], ['mouth', '👄'], ['foot', '🦶']],
    },
    {
        id: 'family', icon: '👨‍👩‍👧', title: 'My family', subtitle: 'La famille',
        words: [['mother', '👩'], ['father', '👨'], ['sister', '👧'], ['brother', '👦'], ['baby', '👶'],
            ['grandmother', '👵'], ['grandfather', '👴']],
    },
    {
        id: 'clothes', icon: '👕', title: 'Clothes', subtitle: 'Les vêtements',
        words: [['T-shirt', '👕'], ['trousers', '👖'], ['dress', '👗'], ['shoes', '👟'], ['cap', '🧢'],
            ['socks', '🧦'], ['coat', '🧥'], ['scarf', '🧣'], ['gloves', '🧤']],
    },
    {
        id: 'weather', icon: '⛅', title: 'The weather', subtitle: 'La météo',
        words: [['sunny', '☀️'], ['rainy', '🌧️'], ['cloudy', '☁️'], ['snowy', '❄️'], ['windy', '🌬️'], ['stormy', '⛈️']],
    },
    {
        id: 'feelings', icon: '😄', title: 'Feelings', subtitle: 'Les émotions',
        words: [['happy', '😄'], ['sad', '😢'], ['angry', '😠'], ['tired', '😴'], ['scared', '😨'],
            ['surprised', '😲'], ['sick', '🤒']],
    },
    {
        id: 'actions', icon: '🏃', title: 'I can…', subtitle: 'Les actions',
        words: [['I can run.', '🏃'], ['I can jump.', '🤸'], ['I can swim.', '🏊'], ['I can sing.', '🎤'],
            ['I can dance.', '💃'], ['I can read.', '📖'], ['I can climb.', '🧗'], ['I can ride a bike.', '🚴'],
            ['I can eat.', '🍽️'], ['I can sleep.', '🛌']],
    },
    {
        id: 'classroom', icon: '🧑‍🏫', title: 'Classroom English', subtitle: 'Les consignes en classe',
        words: [['stand up', '🧍'], ['sit down', '🪑'], ['open your book', '📖'], ['close your book', '📕'],
            ['listen', '👂'], ['be quiet', '🤫'], ['raise your hand', '🙋'], ['look', '👀'],
            ['write', '✍️'], ['draw', '🖍️'], ['clap your hands', '👏']],
    },
];

/** Petites phrases pour décrire une image */
const SENTENCES: [string, string][] = [
    ['🐱', 'It is a cat.'],
    ['🍎', 'It is a red apple.'],
    ['🐶', 'I see a dog.'],
    ['☀️', 'The sun is yellow.'],
    ['🍌', 'The banana is yellow.'],
    ['🌳', 'The tree is green.'],
    ['⚽', 'I have a ball.'],
    ['🐘', 'The elephant is big.'],
    ['🐭', 'The mouse is small.'],
    ['🚗', 'It is a red car.'],
    ['🐸', 'The frog is green.'],
    ['🐦', 'The bird can fly.'],
    ['🐟', 'I see a fish.'],
    ['🎂', 'I like cake.'],
];

type Theme = (typeof THEMES)[number];

/* ---------- Vocabulaire ---------- */
function vocabQ(theme: Theme, word: string, pic: string): Question {
    const others = sample(theme.words.filter(([w]) => w !== word), 3);
    return {
        id: word, type: 'choice',
        prompt: { emoji: '👂' }, say: word,
        choices: shuffle([[word, pic] as [string, string], ...others]).map(([w, p]) => ({ label: p, value: w })),
        answer: word, choiceClass: 'emojis',
        reveal: word, afterSay: word,
    };
}

const vocabActivity = (theme: Theme): Activity => ({
    id: theme.id, icon: theme.icon, title: theme.title, subtitle: theme.subtitle,
    instruction: { text: 'Listen and choose the right picture.', help: 'Écoute et choisis la bonne image.' },
    make: () => sample(theme.words, Math.min(8, theme.words.length)).map(([w, p]) => vocabQ(theme, w, p)),
    makeFor: (id) => {
        const found = theme.words.find(([w]) => w === id);
        return found ? vocabQ(theme, ...found) : null;
    },
});

/* ---------- Décrire une image ---------- */
function sentenceQ(pic: string, s: string): Question {
    return {
        id: s, type: 'order',
        // pas de `say` : la phrase n'est pas lue avant, l'enfant la construit en lisant
        prompt: { emoji: pic },
        pieces: s.split(' '),
        sayPieces: false, // les mots touchés ne sont pas lus non plus
        afterSay: s, // lue seulement une fois la phrase remise en ordre
    };
}

const sentences: Activity = {
    id: 'sentences', icon: '💬', title: 'Describe the picture', subtitle: 'Décris l’image',
    instruction: {
        text: 'Build the sentence.',
        help: 'Touche les mots dans l’ordre pour décrire l’image.',
    },
    make: () => sample(SENTENCES, 6).map(([pic, s]) => sentenceQ(pic, s)),
    makeFor: (id) => {
        const found = SENTENCES.find(([, s]) => s === id);
        return found ? sentenceQ(...found) : null;
    },
};

/* =========================================================================
   COLOUR + OBJECT — « a red book », « a green heart »…
   ========================================================================= */
const COLOURED: Record<string, Record<string, string>> = {
    book: { red: '📕', blue: '📘', green: '📗', orange: '📙' },
    heart: { red: '❤️', blue: '💙', green: '💚', yellow: '💛', purple: '💜', orange: '🧡', black: '🖤', white: '🤍', brown: '🤎' },
    square: { red: '🟥', blue: '🟦', green: '🟩', yellow: '🟨', orange: '🟧', purple: '🟪', brown: '🟫', black: '⬛', white: '⬜' },
    apple: { red: '🍎', green: '🍏' },
    car: { red: '🚗', blue: '🚙' },
};
const article = (colour: string) => (/^[aeiou]/.test(colour) ? 'an' : 'a');

function colourObjectQ(colour: string, object: string): Question | null {
    const target = COLOURED[object]?.[colour];
    if (!target) return null;
    const phrase = `${article(colour)} ${colour} ${object}`;
    // pièges : la même chose d'une autre couleur, et une autre chose de la même couleur
    const memeCouleur = Object.keys(COLOURED).filter((o) => o !== object && COLOURED[o][colour]).map((o) => COLOURED[o][colour]);
    const memeObjet = Object.entries(COLOURED[object]).filter(([c]) => c !== colour).map(([, e]) => e);
    const set = new Set([target, ...sample(memeCouleur, 1), ...sample(memeObjet, 2)]);
    const tous = Object.values(COLOURED).flatMap((x) => Object.values(x));
    while (set.size < 4) set.add(pick(tous));
    return {
        id: `${colour} ${object}`, type: 'choice',
        prompt: { emoji: '👂' }, say: phrase,
        choices: shuffle([...set].slice(0, 4)).map((e) => ({ label: e })), answer: target, choiceClass: 'emojis',
        reveal: phrase, afterSay: phrase,
    };
}

const colourObject: Activity = {
    id: 'colour-object', icon: '🌈', title: 'Colour + object', subtitle: 'a red book, a green heart…',
    instruction: { text: 'Listen and choose the right picture.', help: 'Écoute bien la couleur ET l’objet.' },
    make: () => unique(8, () => {
        const object = pick(Object.keys(COLOURED));
        return colourObjectQ(pick(Object.keys(COLOURED[object])), object)!;
    }),
    makeFor: (id) => {
        const [colour, object] = id.split(' ');
        return colourObjectQ(colour, object);
    },
};

/* =========================================================================
   IN, ON, UNDER — où est le chat ?
   ========================================================================= */
const THINGS = [{ w: 'cat', e: '🐱' }, { w: 'dog', e: '🐶' }, { w: 'ball', e: '⚽' }, { w: 'teddy bear', e: '🧸' }];
const PLACES = [{ w: 'box', e: '📦' }, { w: 'basket', e: '🧺' }];
const PREPS = ['in', 'on', 'under'] as const;

/** Petite scène dessinée : l'objet dans / sur / sous le contenant */
const Scene = ({ thing, place, prep }: { thing: string; place: string; prep: string }) => (
    <span className={`scene scene-${prep}`} aria-label={prep}>
        <span className="scene-place">{place}</span>
        <span className="scene-thing">{thing}</span>
    </span>
);

function whereQ(id: string): Question | null {
    const m = /^(.+) (in|on|under) (.+)$/.exec(id);
    const thing = m && THINGS.find((x) => x.w === m[1]);
    const place = m && PLACES.find((x) => x.w === m[3]);
    if (!m || !thing || !place) return null;
    const phrase = `The ${thing.w} is ${m[2]} the ${place.w}.`;
    return {
        id, type: 'choice',
        prompt: { text: phrase }, say: phrase,
        choices: shuffle([...PREPS]).map((p) => ({ label: <Scene thing={thing.e} place={place.e} prep={p} />, value: p })),
        answer: m[2], choiceClass: 'scenes',
        explain: `${m[2]} = ${{ in: 'dans', on: 'sur', under: 'sous' }[m[2] as 'in' | 'on' | 'under']}`,
        afterSay: phrase,
    };
}

const where: Activity = {
    id: 'in-on-under', icon: '📦', title: 'In, on, under', subtitle: 'Dans, sur, sous',
    instruction: { text: 'Listen and choose the right picture.', help: 'in = dans, on = sur, under = sous.' },
    make: () => unique(8, () => whereQ(`${pick(THINGS).w} ${pick(PREPS)} ${pick(PLACES).w}`)!),
    makeFor: whereQ,
};

/* =========================================================================
   LITTLE DIALOGUES — choisir la bonne réponse
   ========================================================================= */
const DIALOGUES = [
    { q: 'What’s your name?', a: 'My name is Adam.' },
    { q: 'How are you?', a: 'I’m fine, thank you.' },
    { q: 'How old are you?', a: 'I’m six.' },
    { q: 'Where do you live?', a: 'I live in Morocco.' },
    { q: 'Thank you!', a: 'You’re welcome!' },
    { q: 'Goodbye!', a: 'Goodbye! See you soon!' },
    { q: 'What’s your favourite colour?', a: 'My favourite colour is blue.' },
    { q: 'Do you like ice cream?', a: 'Yes, I like ice cream.' },
];
const ANIMALS_Q = [['cat', '🐱'], ['dog', '🐶'], ['bird', '🐦'], ['fish', '🐟'], ['rabbit', '🐰'], ['horse', '🐴']];
const COLOURS_Q = [['red', '🔴'], ['blue', '🔵'], ['green', '🟢'], ['yellow', '🟡'], ['black', '⚫'], ['white', '⚪']];

function dialogueQ(id: string): Question | null {
    const [kind, x] = id.split(' : ');
    let q: string; let a: string; let pool: string[]; let emoji: string | undefined;
    if (kind === 'animal') {
        const found = ANIMALS_Q.find(([w]) => w === x);
        if (!found) return null;
        q = 'What is it?'; a = `It’s a ${x}.`; emoji = found[1];
        pool = ANIMALS_Q.filter(([w]) => w !== x).map(([w]) => `It’s a ${w}.`);
    } else if (kind === 'colour') {
        const found = COLOURS_Q.find(([w]) => w === x);
        if (!found) return null;
        q = 'What colour is it?'; a = `It’s ${x}.`; emoji = found[1];
        pool = COLOURS_Q.filter(([w]) => w !== x).map(([w]) => `It’s ${w}.`);
    } else {
        const d = DIALOGUES.find((y) => y.q === id);
        if (!d) return null;
        q = d.q; a = d.a;
        pool = DIALOGUES.filter((y) => y !== d).map((y) => y.a);
    }
    return {
        id, type: 'choice',
        prompt: { emoji, text: q }, say: q,
        choices: shuffle([a, ...sample(pool, 2)]).map((label) => ({ label })), answer: a, choiceClass: 'sentences',
        afterSay: `${q} ${a}`,
    };
}

const dialogues: Activity = {
    id: 'dialogues', icon: '🗣️', title: 'Little dialogues', subtitle: 'Petites conversations',
    instruction: { text: 'Listen to the question and choose the right answer.', help: 'Écoute la question et choisis la bonne réponse.' },
    make: () => shuffle([
        ...sample(DIALOGUES, 4).map((d) => dialogueQ(d.q)!),
        ...sample(ANIMALS_Q, 2).map(([w]) => dialogueQ(`animal : ${w}`)!),
        ...sample(COLOURS_Q, 2).map(([w]) => dialogueQ(`colour : ${w}`)!),
    ]),
    makeFor: dialogueQ,
};

/* =========================================================================
   FOOD I LIKE — « I like apples » / « I don't like apples »
   ========================================================================= */
const FOODS: [string, string][] = [
    ['apples', '🍎'], ['bananas', '🍌'], ['carrots', '🥕'], ['grapes', '🍇'], ['strawberries', '🍓'],
    ['cake', '🎂'], ['milk', '🥛'], ['eggs', '🥚'], ['fish', '🐟'], ['ice cream', '🍦'],
];
const likeLabel = (pic: string, like: boolean) => `${pic}${like ? '👍' : '👎'}`;

function likeQ(id: string): Question | null {
    const [kind, food] = id.split(' : ');
    const found = FOODS.find(([f]) => f === food);
    if (!found || (kind !== 'like' && kind !== 'dislike')) return null;
    const like = kind === 'like';
    const phrase = like ? `I like ${food}.` : `I don’t like ${food}.`;
    const autre = pick(FOODS.filter(([f]) => f !== food));
    // pièges : le même aliment avec l'autre avis, et un autre aliment avec le même avis
    const choix = [likeLabel(found[1], like), likeLabel(found[1], !like), likeLabel(autre[1], like)];
    return {
        id, type: 'choice',
        prompt: { emoji: '👂' }, say: phrase,
        choices: shuffle(choix).map((label) => ({ label })), answer: choix[0], choiceClass: 'emojis',
        reveal: phrase, explain: like ? 'I like = j’aime 👍' : 'I don’t like = je n’aime pas 👎', afterSay: phrase,
    };
}

const foodLike: Activity = {
    id: 'food-like', icon: '👍', title: 'Food I like', subtitle: 'J’aime / je n’aime pas',
    instruction: { text: 'Listen and choose the right picture.', help: '👍 I like = j’aime. 👎 I don’t like = je n’aime pas.' },
    make: () => sample(FOODS, 8).map(([f], i) => likeQ(`${i % 2 === 0 ? 'like' : 'dislike'} : ${f}`)!),
    makeFor: likeQ,
};

/* ---------- Days, months, yesterday / today / tomorrow ---------- */
const calendar = calendarActivities({
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    yesterday: 'yesterday', today: 'today', tomorrow: 'tomorrow',
    daysActivity: {
        title: 'Days of the week', subtitle: 'Les jours de la semaine',
        instruction: { text: 'Answer the questions about the days.', help: 'Réponds aux questions sur les jours de la semaine.' },
    },
    monthsActivity: {
        title: 'Months of the year', subtitle: 'Les mois de l’année',
        instruction: { text: 'Answer the questions about the months.', help: 'Réponds aux questions sur les mois de l’année.' },
    },
    timeActivity: {
        title: 'Yesterday, today, tomorrow', subtitle: 'Hier, aujourd’hui, demain',
        instruction: {
            text: 'Yesterday is the day before today. Tomorrow is the day after today.',
            help: 'Hier (yesterday), c’est avant aujourd’hui (today). Demain (tomorrow), c’est après.',
        },
    },
    order: (k) => (k === 'day' ? 'Put the days in order.' : 'Put the months in order.'),
    after: (k, x) => (k === 'day' ? `What day comes after ${x}?` : `What month comes after ${x}?`),
    before: (k, x) => (k === 'day' ? `What day comes before ${x}?` : `What month comes before ${x}?`),
    askTomorrow: (d) => `Today is ${d}. Tomorrow will be…?`,
    askYesterday: (d) => `Today is ${d}. Yesterday was…?`,
    askTodayFromYesterday: (d) => `Yesterday was ${d}. Today is…?`,
    askTodayFromTomorrow: (d) => `Tomorrow will be ${d}. Today is…?`,
    whichWord: 'What do we call this day?',
    realToday: 'What day is it today?',
}, 'en-GB');

export const anglais: Subject = {
    id: 'anglais', name: 'Anglais', native: 'English', icon: '📕', color: '#E11D48', lang: 'en-GB',
    activities: [...THEMES.map(vocabActivity), colourObject, where, dialogues, foodLike, sentences, ...calendar],
};
