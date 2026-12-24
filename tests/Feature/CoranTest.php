<?php

namespace Tests\Feature;

use App\Models\Profile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CoranTest extends TestCase
{
    use RefreshDatabase;

    private function listen(Profile $profile, string $sourate): void
    {
        $this->post("/profils/{$profile->id}/resultats", [
            'subject' => 'coran', 'activity' => $sourate, 'score' => 1, 'total' => 1, 'stars' => 3,
            'duration_seconds' => 95, 'details' => [],
        ])->assertSessionHasNoErrors();
    }

    public function test_listens_are_counted_per_surah_and_per_child(): void
    {
        [$adam, $sara] = Profile::factory()->count(2)->create();
        $this->listen($adam, 'fatiha');
        $this->listen($adam, 'fatiha');
        $this->listen($adam, 'nas');
        $this->listen($sara, 'ikhlas');

        $this->get("/profils/{$adam->id}/coran")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Coran/Index')
                ->where('listens', ['fatiha' => 2, 'nas' => 1]));
    }

    public function test_surah_page_opens_the_player(): void
    {
        $profile = Profile::factory()->create();

        $this->get("/profils/{$profile->id}/coran/kawthar")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Coran/Player')->where('sourateId', 'kawthar'));
    }
}
