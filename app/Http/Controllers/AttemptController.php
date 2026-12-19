<?php

namespace App\Http\Controllers;

use App\Models\Profile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class AttemptController extends Controller
{
    /** Enregistre un exercice terminé */
    public function store(Request $request, Profile $profile): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'alpha_dash', 'max:40'],
            'activity' => ['required', 'alpha_dash', 'max:60'],
            'total' => ['required', 'integer', 'min:1', 'max:50'],
            'score' => ['required', 'integer', 'min:0', 'lte:total'],
            'stars' => ['required', 'integer', 'between:1,3'],
            'duration_seconds' => ['required', 'integer', 'min:0', 'max:36000'],
            'details' => ['nullable', 'array', 'max:50'],
            'details.*.item' => ['required', 'string', 'max:200'],
            'details.*.mistakes' => ['required', 'integer', 'min:0', 'max:50'],
        ]);

        $profile->attempts()->create($data);

        return back();
    }
}
