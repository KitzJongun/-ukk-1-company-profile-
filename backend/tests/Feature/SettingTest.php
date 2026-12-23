<?php

namespace Tests\Feature;

use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SettingTest extends TestCase
{
    use RefreshDatabase;

    public function test_publik_bisa_mengambil_informasi_kontak(): void
    {
        \App\Models\SiteSetting::create(['key' => 'email', 'value' => 'halo@example.com']);

        $this->getJson('/api/settings')
            ->assertOk()
            ->assertJsonPath('data.email', 'halo@example.com');
    }

    public function test_admin_bisa_memperbarui_informasi_kontak(): void
    {
        $admin = Admin::create([
            'name' => 'Administrator',
            'email' => 'admin@example.com',
            'password' => 'rahasia123',
        ]);

        Sanctum::actingAs($admin);

        $this->putJson('/api/admin/settings', [
            'settings' => [
                'address' => 'Jl. Baru No. 1, Bandung',
                'email' => 'kontak@example.com',
                'phone' => '+62 811 2222 3333',
            ],
        ])
            ->assertOk()
            ->assertJsonPath('data.address', 'Jl. Baru No. 1, Bandung')
            ->assertJsonPath('data.phone', '+62 811 2222 3333');

        $this->assertDatabaseHas('site_settings', [
            'key' => 'email',
            'value' => 'kontak@example.com',
        ]);
    }

    public function test_tamu_tidak_bisa_mengubah_pengaturan(): void
    {
        $this->putJson('/api/admin/settings', [
            'settings' => ['email' => 'diretas@example.com'],
        ])->assertStatus(401);

        $this->assertDatabaseMissing('site_settings', [
            'key' => 'email',
            'value' => 'diretas@example.com',
        ]);
    }

    public function test_pengaturan_wajib_berupa_array(): void
    {
        $admin = Admin::create([
            'name' => 'Administrator',
            'email' => 'admin@example.com',
            'password' => 'rahasia123',
        ]);

        Sanctum::actingAs($admin);

        $this->putJson('/api/admin/settings', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['settings']);
    }
}
