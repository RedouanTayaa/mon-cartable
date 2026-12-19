<?php

namespace App\Http\Controllers;

use App\Models\Attempt;
use App\Models\Profile;
use App\Support\ReviewQueue;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

/** Suivi des résultats dans le temps (espace parent) */
class ProgressController extends Controller
{
    public function show(Profile $profile): Response
    {
        $attempts = $profile->attempts()->latest()->latest('id')->get();

        // Par exercice : nombre de parties, meilleur résultat, dernier résultat, taux de réussite
        $activities = $attempts
            ->groupBy(fn (Attempt $a) => "{$a->subject}/{$a->activity}")
            ->map(fn ($group) => [
                'plays' => $group->count(),
                'best' => (int) $group->max('stars'),
                'lastStars' => $group->first()->stars,
                'lastAt' => $group->first()->created_at->toIso8601String(),
                'successRate' => (int) round(100 * $group->sum('score') / max(1, $group->sum('total'))),
            ]);

        // Nombre d'exercices par jour sur les 14 derniers jours
        $start = Carbon::today()->subDays(13);
        $perDay = $attempts->countBy(fn (Attempt $a) => $a->created_at->toDateString());
        $days = collect(range(0, 13))->map(function (int $i) use ($start, $perDay) {
            $date = $start->copy()->addDays($i)->toDateString();

            return ['date' => $date, 'count' => $perDay->get($date, 0)];
        });

        // Éléments encore à revoir (ratés et pas encore réussis plusieurs fois de suite)
        $weak = ReviewQueue::for($profile)
            ->take(16)
            ->map(fn ($s) => [
                'key' => $s['key'],
                'item' => $s['item'],
                'seen' => $s['seen'],
                'missed' => $s['missed'],
                'streak' => $s['streak'],
            ]);

        return Inertia::render('Progress', [
            'profile' => $profile->only(['id', 'name', 'avatar', 'color']),
            'summary' => [
                'plays' => $attempts->count(),
                'stars' => array_sum($profile->bestStars()),
                'minutes' => (int) round($attempts->sum('duration_seconds') / 60),
                'activeDays' => $perDay->count(),
            ],
            'activities' => (object) $activities->all(),
            'days' => $days,
            'weak' => $weak,
            'masteryStreak' => ReviewQueue::MASTERY_STREAK,
            'recent' => $attempts->take(30)->map(fn (Attempt $a) => [
                'id' => $a->id,
                'key' => "{$a->subject}/{$a->activity}",
                'score' => $a->score,
                'total' => $a->total,
                'stars' => $a->stars,
                'at' => $a->created_at->toIso8601String(),
            ])->values(),
        ]);
    }
}
