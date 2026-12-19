/* « Qui joue ? » — choix du profil, ajout et modification */
import { Head, Link, useForm } from '@inertiajs/react';
import { useState, type CSSProperties, type FormEvent } from 'react';
import { url } from '@/lib/core';
import type { Profile } from '@/lib/types';

const AVATARS = ['🦁', '🐯', '🐼', '🦊', '🐸', '🦄', '🐱', '🐰', '🦋', '🌸', '🚀', '⚽', '🦖', '🐬'];
const COLORS = ['#3B82F6', '#EC4899', '#16A34A', '#F59E0B', '#8B5CF6', '#E11D48', '#0EA5E9'];

export default function ProfilesIndex({ profiles }: { profiles: Profile[] }) {
    const [editing, setEditing] = useState<Profile | 'new' | null>(profiles.length === 0 ? 'new' : null);

    return (
        <div className="screen profiles">
            <Head title="Qui joue ?" />
            <header className="home-header">
                <h1 className="home-title">🎒 Mon cartable<small>Révisions de CP</small></h1>
            </header>

            {editing ? (
                <ProfileForm
                    key={editing === 'new' ? 'new' : editing.id}
                    profile={editing === 'new' ? null : editing}
                    onCancel={profiles.length ? () => setEditing(null) : undefined}
                    onSaved={() => setEditing(null)}
                />
            ) : (
                <>
                    <h2 className="who">Qui joue ?</h2>
                    <div className="profile-grid">
                        {profiles.map((p) => (
                            <div key={p.id} className="profile-cell">
                                <Link href={url.home(p.id)} className="profile-card card-3d" style={{ '--accent': p.color } as CSSProperties}>
                                    <span className="avatar">{p.avatar}</span>
                                    <span className="name">{p.name}</span>
                                </Link>
                                <button type="button" className="link-btn" onClick={() => setEditing(p)}>✏️ Modifier</button>
                            </div>
                        ))}
                        <div className="profile-cell">
                            <button type="button" className="profile-card add card-3d" onClick={() => setEditing('new')}>
                                <span className="avatar">＋</span>
                                <span className="name">Ajouter</span>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

function ProfileForm({ profile, onCancel, onSaved }: { profile: Profile | null; onCancel?: () => void; onSaved: () => void }) {
    const form = useForm({
        name: profile?.name ?? '',
        avatar: profile?.avatar ?? AVATARS[0],
        color: profile?.color ?? COLORS[0],
    });

    function submit(e: FormEvent) {
        e.preventDefault();
        if (profile) form.put(`/profils/${profile.id}`, { onSuccess: onSaved });
        else form.post('/profils');
    }

    return (
        <form className="profile-form" onSubmit={submit} style={{ '--accent': form.data.color } as CSSProperties}>
            <h2>{profile ? 'Modifier le profil' : 'Nouveau profil'}</h2>

            <div className="preview">
                <span className="avatar">{form.data.avatar}</span>
                <span className="name">{form.data.name || 'Prénom'}</span>
            </div>

            <label className="field">
                <span>Prénom</span>
                <input
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    maxLength={40}
                    autoFocus
                    required
                />
                {form.errors.name && <em className="error">{form.errors.name}</em>}
            </label>

            <fieldset className="field">
                <legend>Image</legend>
                <div className="swatches">
                    {AVATARS.map((a) => (
                        <button key={a} type="button" className={`swatch emoji ${form.data.avatar === a ? 'on' : ''}`} onClick={() => form.setData('avatar', a)}>
                            {a}
                        </button>
                    ))}
                </div>
            </fieldset>

            <fieldset className="field">
                <legend>Couleur</legend>
                <div className="swatches">
                    {COLORS.map((c) => (
                        <button
                            key={c}
                            type="button"
                            aria-label={c}
                            className={`swatch color ${form.data.color === c ? 'on' : ''}`}
                            style={{ background: c }}
                            onClick={() => form.setData('color', c)}
                        />
                    ))}
                </div>
            </fieldset>

            <div className="form-actions">
                {onCancel && <button type="button" className="btn secondary" onClick={onCancel}>Annuler</button>}
                <button type="submit" className="btn" disabled={form.processing}>{profile ? 'Enregistrer' : 'Créer le profil'}</button>
            </div>
        </form>
    );
}
