<?php

namespace Database\Factories;

use App\Models\Profile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Profile>
 */
class ProfileFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->firstName(),
            'avatar' => fake()->randomElement(['🦁', '🦄', '🐼', '🚀']),
            'color' => fake()->randomElement(['#3B82F6', '#EC4899', '#16A34A', '#F59E0B']),
        ];
    }
}
