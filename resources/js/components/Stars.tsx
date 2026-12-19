export default function Stars({ value, max = 3 }: { value: number; max?: number }) {
    return (
        <span className="stars" aria-label={`${value} étoile(s) sur ${max}`}>
            {Array.from({ length: max }, (_, i) => (
                <span key={i} className={i < value ? 'on' : ''}>★</span>
            ))}
        </span>
    );
}
