<?php

namespace Tests\Feature;

use App\Models\Profile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_who_is_playing_screen_lists_profiles(): void
    {
        Profile::factory()->count(2)->create();

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Profiles/Index')->has('profiles', 2));
    }

    public function test_a_profile_can_be_created(): void
    {
        $response = $this->post('/profils', ['name' => 'Sara', 'avatar' => '🦄', 'color' => '#EC4899']);

        $profile = Profile::firstOrFail();
        $response->assertRedirect(route('learn.home', $profile));
        $this->assertSame('Sara', $profile->name);
    }

    public function test_a_profile_needs_a_name_and_a_valid_color(): void
    {
        $this->post('/profils', ['name' => '', 'avatar' => '🦄', 'color' => 'rose'])
            ->assertSessionHasErrors(['name', 'color']);

        $this->assertDatabaseCount('profiles', 0);
    }

    public function test_a_profile_can_be_renamed(): void
    {
        $profile = Profile::factory()->create(['name' => 'Adam']);

        $this->put("/profils/{$profile->id}", ['name' => 'Adam B.', 'avatar' => '🚀', 'color' => '#3B82F6'])
            ->assertRedirect();

        $this->assertSame('Adam B.', $profile->fresh()->name);
    }

    public function test_activity_page_receives_profile_and_best_stars(): void
    {
        $profile = Profile::factory()->create();
        $profile->attempts()->create(['subject' => 'arabe', 'activity' => 'lettres', 'score' => 5, 'total' => 8, 'stars' => 2]);
        $profile->attempts()->create(['subject' => 'arabe', 'activity' => 'lettres', 'score' => 8, 'total' => 8, 'stars' => 3]);

        $this->get("/profils/{$profile->id}/arabe/lettres")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Play')
                ->where('subjectId', 'arabe')
                ->where('activityId', 'lettres')
                ->where('best', ['arabe/lettres' => 3]));
    }
}
