<?php

use App\Http\Controllers\AttemptController;
use App\Http\Controllers\LearnController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProgressController;
use Illuminate\Support\Facades\Route;

// « Qui joue ? »
Route::get('/', [ProfileController::class, 'index'])->name('profiles.index');
Route::post('/profils', [ProfileController::class, 'store'])->name('profiles.store');
Route::put('/profils/{profile}', [ProfileController::class, 'update'])->name('profiles.update');

Route::prefix('/profils/{profile}')
    ->whereNumber('profile')
    ->where(['subject' => '[a-z0-9-]+', 'activity' => '[a-z0-9-]+'])
    ->group(function () {
        Route::get('/', [LearnController::class, 'home'])->name('learn.home');
        Route::get('/suivi', [ProgressController::class, 'show'])->name('progress.show');
        Route::post('/resultats', [AttemptController::class, 'store'])->name('attempts.store');
        Route::get('/badges', [LearnController::class, 'badges'])->name('badges');
        Route::get('/coran', [LearnController::class, 'coran'])->name('coran.index');
        Route::get('/coran/{sourate}', [LearnController::class, 'sourate'])->where('sourate', '[a-z0-9-]+')->name('coran.show');
        Route::get('/{subject}', [LearnController::class, 'subject'])->name('learn.subject');
        Route::get('/{subject}/{activity}', [LearnController::class, 'activity'])->name('learn.activity');
    });
