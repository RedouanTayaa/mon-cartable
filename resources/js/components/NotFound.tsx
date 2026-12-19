import { Link } from '@inertiajs/react';
import { url } from '@/lib/core';
import type { Profile } from '@/lib/types';

export default function NotFound({ profile }: { profile: Profile }) {
    return (
        <div className="screen">
            <div className="result" style={{ margin: '40px auto' }}>
                <div className="result-stars">🤔</div>
                <h2>Exercice introuvable</h2>
                <div className="result-actions">
                    <Link className="btn" href={url.home(profile.id)}>🏠 Retour à l’accueil</Link>
                </div>
            </div>
        </div>
    );
}
