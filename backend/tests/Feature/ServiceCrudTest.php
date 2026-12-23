<?php

namespace Tests\Feature;

use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ServiceCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $admin = Admin::create([
            'name' => 'Administrator',
            'email' => 'admin@example.com',
            'password' => 'rahasia123',
        ]);

        Sanctum::actingAs($admin);
    }

    public function test_admin_bisa_membuat_layanan_dengan_detail(): void
    {
        $response = $this->postJson('/api/admin/services', [
            'title' => 'Pembuatan Website',
            'short_description' => 'Website company profile.',
            'description' => "Paragraf pertama.\n\nParagraf kedua.",
        ]);

        $response
            ->assertCreated()
            ->assertJsonPath('data.title', 'Pembuatan Website')
            ->assertJsonPath('data.description', "Paragraf pertama.\n\nParagraf kedua.");

        $this->assertDatabaseHas('services', [
            'id' => $response->json('data.id'),
            'description' => "Paragraf pertama.\n\nParagraf kedua.",
        ]);
    }

    public function test_detail_layanan_opsional_dan_bisa_dikosongkan_saat_update(): void
    {
        $service = $this->postJson('/api/admin/services', [
            'title' => 'Desain UI/UX',
            'short_description' => 'Desain antarmuka.',
            'description' => 'Detail awal.',
        ])->json('data');

        $this->putJson("/api/admin/services/{$service['id']}", [
            'description' => null,
        ])
            ->assertOk()
            ->assertJsonPath('data.description', null);

        $this->assertDatabaseHas('services', [
            'id' => $service['id'],
            'description' => null,
        ]);
    }

    public function test_layanan_publik_menyertakan_detail(): void
    {
        $this->postJson('/api/admin/services', [
            'title' => 'Aplikasi Web',
            'short_description' => 'Aplikasi sesuai kebutuhan.',
            'description' => 'Detail layanan aplikasi web.',
        ]);

        $this->getJson('/api/services/aplikasi-web')
            ->assertOk()
            ->assertJsonPath('data.description', 'Detail layanan aplikasi web.');
    }
}
