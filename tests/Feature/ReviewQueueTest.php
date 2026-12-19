<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Support\ReviewQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ReviewQueueTest extends TestCase
{
    use RefreshDatabase;

    /** Enregistre une partie : [élément => nombre d'erreurs] */
    private function play(Profile $profile, array $items, string $subject = 'arabe', string $activity = 'lettres'): void
    {
        Carbon::setTestNow(now()->addMinute()); // garantit l'ordre chronologique

        $profile->attempts()->create([
            'subject' => $subject,
            'activity' => $activity,
            'score' => count(array_filter($items, fn ($m) => $m === 0)),
            'total' => count($items),
            'stars' => 2,
            'details' => collect($items)->map(fn ($m, $item) => ['item' => (string) $item, 'mistakes' => $m])->values()->all(),
        ]);
    }

    public function test_a_missed_item_stays_until_it_is_right_twice_in_a_row(): void
    {
        $profile = Profile::factory()->create();

        $this->play($profile, ['ث' => 2, 'ب' => 0]);
        $this->assertSame(['ث'], ReviewQueue::for($profile)->pluck('item')->all());

        $this->play($profile, ['ث' => 0]);
        $this->assertSame(['ث'], ReviewQueue::for($profile)->pluck('item')->all(), 'une seule réussite ne suffit pas');

        $this->play($profile, ['ث' => 1]);
        $this->play($profile, ['ث' => 0]);
        $this->assertCount(1, ReviewQueue::for($profile), 'une nouvelle erreur remet le compteur à zéro');

        $this->play($profile, ['ث' => 0]);
        $this->assertCount(0, ReviewQueue::for($profile), 'deux réussites de suite : acquis');
    }

    public function test_most_recently_missed_items_come_first(): void
    {
        $profile = Profile::factory()->create();

        $this->play($profile, ['ج' => 1]);
        $this->play($profile, ['خ' => 1]);
        $this->play($profile, ['خ' => 1]);

        $this->assertSame(['خ', 'ج'], ReviewQueue::for($profile)->pluck('item')->all());
    }

    public function test_play_page_receives_only_this_activitys_items(): void
    {
        $profile = Profile::factory()->create();
        $this->play($profile, ['ث' => 1]);
        $this->play($profile, ['8+5' => 2], 'maths', 'additions');

        $this->get("/profils/{$profile->id}/maths/additions")
            ->assertInertia(fn (Assert $page) => $page->where('review', ['8+5']));
    }

    public function test_subject_page_counts_items_to_review_per_activity(): void
    {
        $profile = Profile::factory()->create();
        $this->play($profile, ['ث' => 1, 'ذ' => 1, 'ب' => 0]);
        $this->play($profile, ['ar-word' => 1], 'arabe', 'vocabulaire');

        $this->get("/profils/{$profile->id}/arabe")
            ->assertInertia(fn (Assert $page) => $page
                ->where('toReview.arabe/lettres', 2)
                ->where('toReview.arabe/vocabulaire', 1));
    }
}
