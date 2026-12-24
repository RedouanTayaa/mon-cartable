<?php

namespace App\Support;

use App\Models\Profile;
use Illuminate\Support\Carbon;

/**
 * Chiffres qui servent aux badges et à la série de jours :
 * exercices faits, jours d'entraînement, série de défis du jour, sourates écoutées.
 */
class ProfileStats
{
    /** @return array{plays: int, activeDays: int, defiStreak: int, defiBestStreak: int, coranHeard: list<string>} */
    public static function for(Profile $profile): array
    {
        $attempts = $profile->attempts()->get(['subject', 'activity', 'created_at']);

        // l'écoute d'une sourate n'est pas un exercice (le quiz du Coran, si)
        $isListening = fn ($a) => $a->subject === 'coran' && $a->activity !== 'quiz';

        $defiDays = $attempts
            ->where('subject', 'defi')
            ->map(fn ($a) => $a->created_at->toDateString())
            ->unique()
            ->sort()
            ->values()
            ->all();

        return [
            'plays' => $attempts->reject($isListening)->count(),
            'activeDays' => $attempts->map(fn ($a) => $a->created_at->toDateString())->unique()->count(),
            'defiStreak' => self::currentStreak($defiDays),
            'defiBestStreak' => self::bestStreak($defiDays),
            'coranHeard' => $attempts->filter($isListening)->pluck('activity')->unique()->values()->all(),
        ];
    }

    /**
     * Jours de suite jusqu'à aujourd'hui (ou hier : la série n'est pas perdue tant que la journée n'est pas finie).
     *
     * @param  list<string>  $days  dates « Y-m-d » triées
     */
    public static function currentStreak(array $days): int
    {
        $set = array_flip($days);
        $day = Carbon::today();
        if (! isset($set[$day->toDateString()])) {
            $day = $day->subDay();
        }
        $streak = 0;
        while (isset($set[$day->toDateString()])) {
            $streak++;
            $day = $day->subDay();
        }

        return $streak;
    }

    /** @param  list<string>  $days  dates « Y-m-d » triées */
    public static function bestStreak(array $days): int
    {
        $best = 0;
        $run = 0;
        $previous = null;
        foreach ($days as $d) {
            $date = Carbon::parse($d);
            $run = $previous && $previous->copy()->addDay()->isSameDay($date) ? $run + 1 : 1;
            $best = max($best, $run);
            $previous = $date;
        }

        return $best;
    }
}
