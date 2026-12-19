<?php

namespace App\Support;

use App\Models\Attempt;
use App\Models\Profile;
use Illuminate\Support\Collection;

/**
 * Liste des éléments « à revoir » d'un enfant (lettres, syllabes, calculs…).
 *
 * Règle : un élément raté au moins une fois reste à revoir tant qu'il n'a pas été
 * réussi du premier coup MASTERY_STREAK fois de suite. Les plus souvent ratés
 * récemment passent en premier.
 */
class ReviewQueue
{
    public const MASTERY_STREAK = 2;

    /** Nombre de dernières apparitions prises en compte pour la priorité */
    private const RECENT_WINDOW = 5;

    /**
     * @return Collection<int, array{key: string, item: string, seen: int, missed: int, streak: int, recentMisses: int, lastAt: string}>
     */
    public static function for(Profile $profile, ?string $subject = null, ?string $activity = null): Collection
    {
        $attempts = $profile->attempts()
            ->when($subject, fn ($q) => $q->where('subject', $subject))
            ->when($activity, fn ($q) => $q->where('activity', $activity))
            ->orderBy('created_at')
            ->orderBy('id')
            ->get(['subject', 'activity', 'details', 'created_at']);

        $items = [];
        foreach ($attempts as $attempt) {
            /** @var Attempt $attempt */
            $key = "{$attempt->subject}/{$attempt->activity}";
            foreach ($attempt->details ?? [] as $detail) {
                $item = (string) ($detail['item'] ?? '');
                if ($item === '') {
                    continue;
                }
                $missed = (int) ($detail['mistakes'] ?? 0) > 0;
                $s = $items["{$key}|{$item}"] ??= [
                    'key' => $key, 'item' => $item, 'seen' => 0, 'missed' => 0, 'streak' => 0, 'history' => [], 'lastAt' => '',
                ];
                $s['seen']++;
                $s['missed'] += $missed ? 1 : 0;
                $s['streak'] = $missed ? 0 : $s['streak'] + 1;
                $s['history'] = array_slice([...$s['history'], $missed], -self::RECENT_WINDOW);
                $s['lastAt'] = $attempt->created_at->toIso8601String();
                $items["{$key}|{$item}"] = $s;
            }
        }

        return collect($items)
            ->filter(fn ($s) => $s['missed'] > 0 && $s['streak'] < self::MASTERY_STREAK)
            ->map(function ($s) {
                $s['recentMisses'] = count(array_filter($s['history']));
                unset($s['history']);

                return $s;
            })
            ->sortBy([['recentMisses', 'desc'], ['lastAt', 'desc']])
            ->values();
    }
}
