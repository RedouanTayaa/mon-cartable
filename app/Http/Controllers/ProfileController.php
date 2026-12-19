<?php

namespace App\Http\Controllers;

use App\Models\Profile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /** Écran « Qui joue ? » */
    public function index(): Response
    {
        return Inertia::render('Profiles/Index', [
            'profiles' => Profile::query()->orderBy('id')->get(['id', 'name', 'avatar', 'color']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $profile = Profile::create($this->validated($request));

        return redirect()->route('learn.home', $profile);
    }

    public function update(Request $request, Profile $profile): RedirectResponse
    {
        $profile->update($this->validated($request));

        return back();
    }

    /** @return array{name: string, avatar: string, color: string} */
    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:40'],
            'avatar' => ['required', 'string', 'max:16'],
            'color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ]);
    }
}
