<?php

namespace App\Models;

use Database\Factories\ProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'avatar', 'color'])]
class Profile extends Model
{
    /** @use HasFactory<ProfileFactory> */
    use HasFactory;

    /** @return HasMany<Attempt, $this> */
    public function attempts(): HasMany
    {
        return $this->hasMany(Attempt::class);
    }

    /**
     * Meilleures étoiles par exercice, sous la forme ['arabe/lettres' => 3, ...].
     *
     * @return array<string, int>
     */
    public function bestStars(): array
    {
        return $this->attempts()
            ->selectRaw('subject, activity, MAX(stars) as best')
            ->groupBy('subject', 'activity')
            ->get()
            ->mapWithKeys(fn ($row) => ["{$row->subject}/{$row->activity}" => (int) $row->best])
            ->all();
    }
}
