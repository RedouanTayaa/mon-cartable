<?php

namespace Tests\Feature;

use App\Models\Profile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AttemptTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return [
            'subject' => 'maths',
            'activity' => 'additions',
            'score' => 7,
            'total' => 8,
            'stars' => 2,
            'duration_seconds' => 95,
            'details' => [['item' => '3+4', 'mistakes' => 0], ['item' => '8+5', 'mistakes' => 2]],
            ...$overrides,
        ];
    }

    public function test_a_finished_exercise_is_saved_for_the_profile(): void
    {
        $profile = Profile::factory()->create();

        $this->post("/profils/{$profile->id}/resultats", $this->payload())->assertRedirect();

        $attempt = $profile->attempts()->firstOrFail();
        $this->assertSame(7, $attempt->score);
        $this->assertSame('8+5', $attempt->details[1]['item']);
    }

    public function test_score_cannot_exceed_total(): void
    {
        $profile = Profile::factory()->create();

        $this->post("/profils/{$profile->id}/resultats", $this->payload(['score' => 9]))
            ->assertSessionHasErrors('score');

        $this->assertDatabaseCount('attempts', 0);
    }

    public function test_progress_page_summarises_results_and_weak_items(): void
    {
        $profile = Profile::factory()->create();
        $this->post("/profils/{$profile->id}/resultats", $this->payload());
        $this->post("/profils/{$profile->id}/resultats", $this->payload(['stars' => 3, 'score' => 8]));

        $this->get("/profils/{$profile->id}/suivi")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Progress')
                ->where('summary.plays', 2)
                ->where('summary.stars', 3)
                ->where('activities.maths/additions.plays', 2)
                ->where('activities.maths/additions.best', 3)
                ->has('days', 14)
                ->where('weak.0.item', '8+5')
                ->where('weak.0.missed', 2)
                ->has('recent', 2));
    }

    public function test_results_of_one_child_do_not_show_for_the_other(): void
    {
        [$adam, $sara] = Profile::factory()->count(2)->create();
        $this->post("/profils/{$adam->id}/resultats", $this->payload());

        $this->get("/profils/{$sara->id}/suivi")
            ->assertInertia(fn (Assert $page) => $page->where('summary.plays', 0));
    }
}
