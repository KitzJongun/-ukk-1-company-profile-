<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Portfolio;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Menguji siklus CRUD portofolio melalui REST API admin + akses publik,
 * termasuk pengelolaan gambar di storage.
 */
class PortfolioCrudTest extends TestCase
{
    use RefreshDatabase;

    private Admin $admin;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');

        $this->admin = Admin::create([
            'name' => 'Administrator',
            'email' => 'admin@example.com',
            'password' => 'rahasia123',
        ]);

        Sanctum::actingAs($this->admin);
    }

    public function test_admin_bisa_melihat_daftar_dan_detail_portofolio(): void
    {
        $portfolio = Portfolio::create([
            'title' => 'Website Klien A',
            'slug' => 'website-klien-a',
            'short_description' => 'Company profile.',
            'full_detail' => 'Detail proyek.',
            'project_date' => '2025-06-15',
        ]);

        $this->getJson('/api/admin/portfolios')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $portfolio->id);

        $this->getJson("/api/admin/portfolios/{$portfolio->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Website Klien A');

        $this->getJson('/api/portfolios/website-klien-a')
            ->assertOk()
            ->assertJsonPath('data.title', 'Website Klien A');
    }

    public function test_admin_bisa_membuat_portofolio_dengan_gambar(): void
    {
        $response = $this->post('/api/admin/portfolios', [
            'title' => 'Aplikasi Kasir UMKM',
            'short_description' => 'Aplikasi kasir sederhana.',
            'full_detail' => 'Proyek aplikasi kasir untuk UMKM.',
            'project_date' => '2025-08-01',
            'images' => [UploadedFile::fake()->image('cover.jpg')],
        ], ['Accept' => 'application/json']);

        $response
            ->assertCreated()
            ->assertJsonPath('data.title', 'Aplikasi Kasir UMKM')
            ->assertJsonPath('data.slug', 'aplikasi-kasir-umkm')
            ->assertJsonCount(1, 'data.images');

        $portfolioId = $response->json('data.id');

        $this->assertDatabaseHas('portfolios', [
            'id' => $portfolioId,
            'slug' => 'aplikasi-kasir-umkm',
        ]);
        $this->assertDatabaseHas('portfolio_images', [
            'portfolio_id' => $portfolioId,
        ]);

        $imagePath = $response->json('data.images.0.image_path');
        Storage::disk('public')->assertExists($imagePath);
    }

    public function test_admin_bisa_mengubah_portofolio_dan_menghapus_gambar(): void
    {
        $createResponse = $this->post('/api/admin/portfolios', [
            'title' => 'Website Lama',
            'short_description' => 'Deskripsi lama.',
            'full_detail' => 'Detail lama.',
            'project_date' => '2024-01-10',
            'images' => [UploadedFile::fake()->image('lama.jpg')],
        ], ['Accept' => 'application/json']);

        $portfolioId = $createResponse->json('data.id');
        $imageId = $createResponse->json('data.images.0.id');
        $imagePath = $createResponse->json('data.images.0.image_path');

        $this->putJson("/api/admin/portfolios/{$portfolioId}", [
            'title' => 'Website Baru',
            'short_description' => 'Deskripsi baru.',
            'full_detail' => 'Detail baru.',
            'project_date' => '2025-02-20',
            'deleted_image_ids' => [$imageId],
        ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Website Baru')
            ->assertJsonPath('data.slug', 'website-baru')
            ->assertJsonPath('data.full_detail', 'Detail baru.')
            ->assertJsonCount(0, 'data.images');

        $this->assertDatabaseHas('portfolios', [
            'id' => $portfolioId,
            'title' => 'Website Baru',
            'slug' => 'website-baru',
        ]);
        $this->assertDatabaseMissing('portfolio_images', ['id' => $imageId]);
        Storage::disk('public')->assertMissing($imagePath);
    }

    public function test_admin_bisa_menghapus_portofolio_beserta_gambarnya(): void
    {
        $createResponse = $this->post('/api/admin/portfolios', [
            'title' => 'Proyek Sementara',
            'short_description' => 'Akan dihapus.',
            'full_detail' => 'Detail sementara.',
            'project_date' => '2025-03-01',
            'images' => [UploadedFile::fake()->image('hapus.jpg')],
        ], ['Accept' => 'application/json']);

        $portfolioId = $createResponse->json('data.id');
        $imagePath = $createResponse->json('data.images.0.image_path');

        $this->deleteJson("/api/admin/portfolios/{$portfolioId}")->assertOk();

        $this->assertDatabaseMissing('portfolios', ['id' => $portfolioId]);
        $this->assertDatabaseMissing('portfolio_images', ['portfolio_id' => $portfolioId]);
        Storage::disk('public')->assertMissing($imagePath);
    }

    public function test_admin_bisa_menyimpan_dan_mengubah_link_proyek(): void
    {
        $createResponse = $this->postJson('/api/admin/portfolios', [
            'title' => 'Portofolio PGIM',
            'short_description' => 'Portofolio pribadi.',
            'full_detail' => 'Detail proyek portofolio.',
            'project_date' => '2026-12-01',
            'project_url' => '/portfolio-pgim/index.html',
        ]);

        $createResponse
            ->assertCreated()
            ->assertJsonPath('data.slug', 'portofolio-pgim')
            ->assertJsonPath('data.project_url', '/portfolio-pgim/index.html');

        $portfolioId = $createResponse->json('data.id');

        $this->getJson('/api/portfolios/portofolio-pgim')
            ->assertOk()
            ->assertJsonPath('data.project_url', '/portfolio-pgim/index.html');

        $this->putJson("/api/admin/portfolios/{$portfolioId}", [
            'project_url' => 'https://example.com/demo',
        ])
            ->assertOk()
            ->assertJsonPath('data.project_url', 'https://example.com/demo');

        $this->assertDatabaseHas('portfolios', [
            'id' => $portfolioId,
            'project_url' => 'https://example.com/demo',
        ]);
    }

    public function test_link_proyek_tidak_aman_ditolak(): void
    {
        $this->postJson('/api/admin/portfolios', [
            'title' => 'Link Tidak Aman',
            'short_description' => 'Deskripsi.',
            'full_detail' => 'Detail.',
            'project_date' => '2026-01-01',
            'project_url' => 'javascript:alert(1)',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['project_url'])
            ->assertJsonPath(
                'errors.project_url.0',
                'Link proyek harus diawali http://, https://, atau / (path internal).'
            );
    }

    public function test_portofolio_wajib_memiliki_data_utama(): void
    {
        $this->postJson('/api/admin/portfolios', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'title',
                'short_description',
                'full_detail',
                'project_date',
            ]);
    }

    public function test_tamu_tidak_bisa_mengakses_crud_portofolio(): void
    {
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/admin/portfolios')->assertStatus(401);
        $this->postJson('/api/admin/portfolios', [
            'title' => 'Tanpa Izin',
            'short_description' => 'Tidak boleh.',
            'full_detail' => 'Tidak boleh.',
            'project_date' => '2025-01-01',
        ])->assertStatus(401);
    }
}
