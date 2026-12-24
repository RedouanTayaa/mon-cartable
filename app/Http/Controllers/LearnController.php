<?php

namespace App\Http\Controllers;

use App\Models\Profile;
use App\Support\ProfileStats;
use App\Support\ReviewQueue;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Écrans de jeu. Le contenu des exercices vit côté React (resources/js/content) ;
 * le serveur fournit le profil et ses meilleures étoiles.
 */
class LearnController extends Controller
{
    /** Le défi du jour : un exercice qui mélange les 4 matières */
    public const DEFI = 'defi';

    public function home(Profile $profile): Response
    {
        return Inertia::render('Home', [
            ...$this->props($profile),
            'defiToday' => $profile->attempts()
                ->where('subject', self::DEFI)
                ->whereDate('created_at', today())
                ->exists(),
            'stats' => ProfileStats::for($profile),
        ]);
    }

    /** Les badges de l'enfant */
    public function badges(Profile $profile): Response
    {
        return Inertia::render('Badges', [
            ...$this->props($profile),
            'stats' => ProfileStats::for($profile),
        ]);
    }

    /** Coran : la liste des sourates */
    public function coran(Profile $profile): Response
    {
        return Inertia::render('Coran/Index', [
            ...$this->props($profile),
            'listens' => $this->listens($profile),
        ]);
    }

    /** Coran : écouter une sourate */
    public function sourate(Profile $profile, string $sourate): Response
    {
        if ($sourate === 'quiz') {
            return $this->activity($profile, 'coran', 'quiz');
        }

        return Inertia::render('Coran/Player', [
            ...$this->props($profile),
            'sourateId' => $sourate,
            'listens' => $this->listens($profile),
        ]);
    }

    /**
     * Nombre d'écoutes complètes par sourate : { fatiha: 3 }
     *
     * @return object
     */
    private function listens(Profile $profile)
    {
        return (object) $profile->attempts()
            ->where('subject', 'coran')
            ->selectRaw('activity, COUNT(*) as n')
            ->groupBy('activity')
            ->pluck('n', 'activity')
            ->map(fn ($n) => (int) $n)
            ->all();
    }

    public function subject(Profile $profile, string $subject): Response
    {
        return Inertia::render('Subject', [
            ...$this->props($profile),
            'subjectId' => $subject,
            // nombre d'éléments à revoir par exercice : { 'arabe/lettres': 3 }
            'toReview' => (object) ReviewQueue::for($profile, $subject)->countBy('key')->all(),
        ]);
    }

    public function activity(Profile $profile, string $subject, string $activity): Response
    {
        return Inertia::render('Play', [
            ...$this->props($profile),
            'subjectId' => $subject,
            'activityId' => $activity,
            // éléments ratés à reposer en priorité dans la partie
            'review' => $subject === self::DEFI
                ? $this->defiReview($profile)
                : ReviewQueue::for($profile, $subject, $activity)->pluck('item')->take(10)->values(),
        ]);
    }

    /**
     * Pour le défi : ce qui est à revoir dans TOUTES les matières,
     * sous la forme « francais/sons|ou : loup » (exercice d'origine + élément).
     *
     * @return Collection<int, string>
     */
    private function defiReview(Profile $profile)
    {
        return ReviewQueue::for($profile)
            ->map(fn ($r) => str_starts_with($r['key'], self::DEFI.'/') ? $r['item'] : "{$r['key']}|{$r['item']}")
            ->unique()
            ->take(10)
            ->values();
    }

    /** @return array<string, mixed> */
    private function props(Profile $profile): array
    {
        return [
            'profile' => $profile->only(['id', 'name', 'avatar', 'color']),
            'best' => (object) $profile->bestStars(),
        ];
    }
}
