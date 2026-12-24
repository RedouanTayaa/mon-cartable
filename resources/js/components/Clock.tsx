/* Une horloge à aiguilles : petite aiguille rouge (heures), grande aiguille bleue (minutes) */
export default function Clock({ h, m, size = 210 }: { h: number; m: number; size?: number }) {
    const hourAngle = ((h % 12) + m / 60) * 30;
    const minuteAngle = m * 6;
    const hand = (angle: number, length: number, width: number, color: string) => (
        <line x1="100" y1="100" x2="100" y2={100 - length} stroke={color} strokeWidth={width} strokeLinecap="round"
            transform={`rotate(${angle} 100 100)`} />
    );
    return (
        <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label="horloge" className="clock">
            <circle cx="100" cy="100" r="94" fill="#fff" stroke="#2B2A33" strokeWidth="6" />
            {Array.from({ length: 60 }, (_, i) => (
                <line key={i} x1="100" y1="12" x2="100" y2={i % 5 === 0 ? 24 : 18} stroke="#2B2A33"
                    strokeWidth={i % 5 === 0 ? 3 : 1} transform={`rotate(${i * 6} 100 100)`} />
            ))}
            {Array.from({ length: 12 }, (_, i) => {
                const n = i + 1;
                const a = (n * 30 * Math.PI) / 180;
                return (
                    <text key={n} x={100 + 62 * Math.sin(a)} y={100 - 62 * Math.cos(a) + 8} textAnchor="middle"
                        fontSize="22" fontWeight="700" fill="#2B2A33" fontFamily="Andika, sans-serif">{n}</text>
                );
            })}
            {hand(minuteAngle, 74, 6, '#2563EB')}
            {hand(hourAngle, 48, 9, '#DC2626')}
            <circle cx="100" cy="100" r="7" fill="#2B2A33" />
        </svg>
    );
}
