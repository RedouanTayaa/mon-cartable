/* Formes géométriques simples (CP) */
export type ShapeName = 'rond' | 'carré' | 'triangle' | 'rectangle';
export const SHAPES: ShapeName[] = ['rond', 'carré', 'triangle', 'rectangle'];

export default function Shape({ name, color = '#3B82F6', size = 84 }: { name: ShapeName; color?: string; size?: number }) {
    const common = { fill: color, stroke: '#1F2937', strokeWidth: 4 };
    return (
        <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={name}>
            {name === 'rond' && <circle cx="50" cy="50" r="40" {...common} />}
            {name === 'carré' && <rect x="12" y="12" width="76" height="76" {...common} />}
            {name === 'triangle' && <polygon points="50,10 92,88 8,88" {...common} strokeLinejoin="round" />}
            {name === 'rectangle' && <rect x="4" y="26" width="92" height="48" {...common} />}
        </svg>
    );
}
