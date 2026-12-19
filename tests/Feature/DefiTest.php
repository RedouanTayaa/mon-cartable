<?php

namespace Tests\Feature;

use App\Models\Profile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DefiTest extends TestCase
{
    use RefreshDatabase;

    private function play(Profile $profile, string $subject, string $activity, array $items): void
    {
        Carbon::setTestNow(now()->addMinute());
        $profile->attempts()->create([
            'subject' => $subject, 'activity' => $activity, 'score' => 0, 'total' => count($items), 'stars' => 1,
            'details' => collect($items)->map(fn ($m, $item) => ['item' => (string) $item, 'mistakes' => $m])->values()->all(),
        ]);
    }

    public function test_defi_reviews_missed_items_from_every_subject(): void
    {
        $profile = Profile::factory()->create();
        $this->play($profile, 'arabe', 'lettres', ['ث' => 1]);
        $this->play($profile, 'maths', 'additions', ['8+5' => 2]);
        $this->play($profile, 'defi', 'jour', ['francais/sons|ou : loup' => 1]);

        $this->get("/profils/{$profile->id}/defi/jour")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Play')
                ->where('review', fn ($review) => collect($review)->sort()->values()->all() === [
                    'arabe/lettres|ث',
                    'francais/sons|ou : loup',
                    'maths/additions|8+5',
                ]));
    }

    public function test_home_shows_whether_the_defi_was_done_today(): void
    {
        $profile = Profile::factory()->create();

        $this->get("/profils/{$profile->id}")->assertInertia(fn (Assert $page) => $page->where('defiToday', false));

        $this->post("/profils/{$profile->id}/resultats", [
            'subject' => 'defi', 'activity' => 'jour', 'score' => 8, 'total' => 8, 'stars' => 3, 'duration_seconds' => 120,
            'details' => [['item' => 'arabe/lecture|اَلْقِطُّ نَائِمٌ.', 'mistakes' => 0]],
        ])->assertSessionHasNoErrors();

        $this->get("/profils/{$profile->id}")->assertInertia(fn (Assert $page) => $page->where('defiToday', true));
    }
}
