<?php

namespace Tests\Feature;

use App\Models\Profile;
use App\Support\ProfileStats;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BadgesTest extends TestCase
{
    use RefreshDatabase;

    private function attempt(Profile $profile, string $subject, string $activity, string $when): void
    {
        $a = $profile->attempts()->create(['subject' => $subject, 'activity' => $activity, 'score' => 1, 'total' => 1, 'stars' => 3]);
        $a->created_at = Carbon::parse($when);
        $a->save();
    }

    public function test_streak_counts_consecutive_days_up_to_today_or_yesterday(): void
    {
        Carbon::setTestNow('2026-12-24 18:00');

        $this->assertSame(3, ProfileStats::currentStreak(['2026-12-20', '2026-12-22', '2026-12-23', '2026-12-24']));
        $this->assertSame(2, ProfileStats::currentStreak(['2026-12-22', '2026-12-23']), 'hier compte encore');
        $this->assertSame(0, ProfileStats::currentStreak(['2026-12-20', '2026-12-21']));
        $this->assertSame(3, ProfileStats::bestStreak(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10']));
    }

    public function test_home_and_badges_receive_the_stats(): void
    {
        Carbon::setTestNow('2026-12-24 18:00');
        $profile = Profile::factory()->create();
        $this->attempt($profile, 'defi', 'jour', '2026-12-23 10:00');
        $this->attempt($profile, 'defi', 'jour', '2026-12-24 10:00');
        $this->attempt($profile, 'maths', 'additions', '2026-12-24 11:00');
        $this->attempt($profile, 'coran', 'fatiha', '2026-12-24 12:00'); // écoute : pas un exercice
        $this->attempt($profile, 'coran', 'quiz', '2026-12-24 12:30');   // le quiz, si

        $this->get("/profils/{$profile->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.defiStreak', 2)
                ->where('stats.plays', 4)
                ->where('stats.activeDays', 2)
                ->where('stats.coranHeard', ['fatiha']));

        $this->get("/profils/{$profile->id}/badges")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Badges')->where('stats.defiBestStreak', 2));
    }

    public function test_coran_quiz_opens_as_an_exercise(): void
    {
        $profile = Profile::factory()->create();

        $this->get("/profils/{$profile->id}/coran/quiz")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Play')->where('subjectId', 'coran')->where('activityId', 'quiz'));
    }
}
