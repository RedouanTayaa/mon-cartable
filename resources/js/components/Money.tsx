/*
 * Billets et pièces en euros, dessinés en CSS (dessin simplifié, pas une reproduction).
 *   Pièces : 1 € (centre argent, bord doré) et 2 € (centre doré, bord argent)
 *   Billets : 5 € gris, 10 € rouge, 20 € bleu, 50 € orange
 */
export const COINS = [1, 2];
export const NOTES = [5, 10, 20, 50];

export const moneyName = (v: number) =>
    v <= 2 ? `pièce de ${v} euro${v > 1 ? 's' : ''}` : `billet de ${v} euros`;

export default function Money({ value }: { value: number }) {
    if (COINS.includes(value)) {
        return (
            <span className={`coin coin-${value}`} role="img" aria-label={moneyName(value)}>
                <span className="coin-value">{value}</span>
                <span className="coin-euro">€</span>
            </span>
        );
    }
    return (
        <span className={`note note-${value}`} role="img" aria-label={moneyName(value)}>
            <span className="note-value">{value}</span>
            <span className="note-arch" aria-hidden="true" />
            <span className="note-label">EURO</span>
            <span className="note-value small">{value}</span>
        </span>
    );
}

/** Une rangée d'argent (du plus grand au plus petit) */
export function MoneyRow({ values }: { values: number[] }) {
    return (
        <div className="money-row">
            {[...values].sort((a, b) => b - a).map((v, i) => <Money key={i} value={v} />)}
        </div>
    );
}
