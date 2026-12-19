<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Une ligne = un exercice terminé par un enfant.
     */
    public function up(): void
    {
        Schema::create('attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_id')->constrained()->cascadeOnDelete();
            $table->string('subject', 40);          // ex : arabe
            $table->string('activity', 60);         // ex : lettres
            $table->unsignedSmallInteger('score');  // réussis du premier coup
            $table->unsignedSmallInteger('total');  // nombre de questions
            $table->unsignedTinyInteger('stars');   // 1 à 3
            $table->unsignedInteger('duration_seconds')->default(0);
            $table->json('details')->nullable();    // [{ item, mistakes }] pour repérer les difficultés
            $table->timestamps();

            $table->index(['profile_id', 'subject', 'activity']);
            $table->index(['profile_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attempts');
    }
};
