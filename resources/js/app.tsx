import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import type { ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { sounds, speech } from '@/lib/core';

speech.init();
// Le son et la voix ne s'activent qu'après un premier toucher (règle des navigateurs)
document.addEventListener('pointerdown', () => {
    sounds.ensure();
    speech.unlock();
}, { once: true });

createInertiaApp({
    title: (title) => (title ? `${title} · Mon cartable` : 'Mon cartable'),
    resolve: (name) => {
        const pages = import.meta.glob<{ default: ComponentType }>('./Pages/**/*.tsx', { eager: true });
        return pages[`./Pages/${name}.tsx`];
    },
    setup({ el, App, props }) {
        createRoot(el!).render(<App {...props} />);
    },
});
