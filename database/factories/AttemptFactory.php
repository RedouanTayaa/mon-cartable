<?php

namespace Database\Factories;

use App\Models\Attempt;
use App\Models\Profile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Attempt>
 */
class AttemptFactory extends Factory
{
    public function definition(): array
    {
        $total = 8;
        $score = fake()->numberBetween(0, $total);

        return [
            'profile_id' => Profile::factory(),
            'subject' => 'maths',
            'activity' => 'additions',
            'score' => $score,
            'total' => $total,
            'stars' => $score / $total >= 0.9 ? 3 : ($score / $total >= 0.6 ? 2 : 1),
            'duration_seconds' => fake()->numberBetween(30, 300),
            'details' => [['item' => '3+4', 'mistakes' => 0]],
        ];
    }
}
