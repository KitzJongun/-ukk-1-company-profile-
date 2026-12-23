<?php

namespace Database\Seeders;

use App\Models\Contact;
use App\Models\Page;
use App\Models\Portfolio;
use App\Models\PortfolioImage;
use App\Models\Service;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'test@example.com'],
            ['name' => 'Test User', 'password' => bcrypt('password')]
        );

        $this->call(AdminSeeder::class);

        // Halaman statis dummy. Halaman About memakai slug "about" agar
        // terbaca oleh /about di frontend. Data lama ber-slug "about-us"
        // dimigrasikan otomatis tanpa menimpa konten yang sudah diedit admin.
        $aboutPage = Page::where('slug', 'about')->first();

        if (! $aboutPage && $legacyAbout = Page::where('slug', 'about-us')->first()) {
            $legacyAbout->update(['slug' => 'about']);
            $aboutPage = $legacyAbout;
        }

        if (! $aboutPage) {
            Page::create([
                'title' => 'Tentang Kami',
                'slug' => 'about',
                'content' => "Nusantara Digital adalah studio digital yang membantu UMKM dan perusahaan membangun website, aplikasi, dan strategi konten.\n\nKami fokus pada solusi yang cepat, modern, dan mudah dikelola.",
                'image' => null,
            ]);
        }

        Page::updateOrCreate(
            ['slug' => 'home'],
            [
                'title' => 'Beranda',
                'content' => 'Selamat datang di Nusantara Digital.',
                'image' => null,
            ]
        );

        // Layanan dummy.
        $services = [
            [
                'title' => 'Pembuatan Website',
                'short_description' => 'Website company profile, landing page, dan e-commerce.',
                'description' => "Kami membangun website yang cepat, responsif, dan mudah dikelola, mulai dari company profile, landing page, hingga e-commerce.\n\nSetiap website disesuaikan dengan identitas bisnis Anda dan dilengkapi struktur konten yang siap dikembangkan.",
            ],
            [
                'title' => 'Aplikasi Web',
                'short_description' => 'Aplikasi berbasis web yang disesuaikan kebutuhan bisnis.',
                'description' => "Aplikasi web dibangun sesuai alur kerja bisnis Anda, mulai dari sistem internal, dashboard, hingga portal pelanggan.\n\nKami mengutamakan keamanan, performa, dan kemudahan penggunaan agar tim Anda dapat segera beradaptasi.",
            ],
            [
                'title' => 'Desain UI/UX',
                'short_description' => 'Desain antarmuka modern dan pengalaman pengguna optimal.',
                'description' => "Kami merancang antarmuka yang jelas dan mudah dipahami dengan pendekatan berbasis kebutuhan pengguna.\n\nHasilnya berupa desain siap implementasi yang memperhatikan hierarki visual, konsistensi, dan aksesibilitas.",
            ],
        ];

        foreach ($services as $service) {
            Service::updateOrCreate(
                ['slug' => \Illuminate\Support\Str::slug($service['title'])],
                [
                    'title' => $service['title'],
                    'short_description' => $service['short_description'],
                    'description' => $service['description'],
                    'icon' => null,
                ]
            );
        }

        // Portofolio dummy.
        $portfolio = Portfolio::updateOrCreate(
            ['slug' => 'website-company-profile-klien-a'],
            [
                'title' => 'Website Company Profile Klien A',
                'short_description' => 'Redesain website company profile dengan CMS custom.',
                'full_detail' => 'Proyek redesain website company profile yang meningkatkan kecepatan dan konversi.',
                'project_date' => '2025-06-15',
            ]
        );

        // Pengaturan situs (opsional).
        $settings = [
            'site_name' => 'Nusantara Digital',
            'tagline' => 'Mitra transformasi digital untuk UMKM dan perusahaan yang ingin tumbuh melalui website, aplikasi, dan strategi konten yang tepat sasaran.',
            'address' => 'Jl. Merdeka No. 10, Jakarta',
            'email' => 'hello@nusantaradigital.id',
            'phone' => '+62 812 3456 7890',
            'working_hours' => 'Senin–Jumat, 09.00–17.00 WIB',
        ];

        foreach ($settings as $key => $value) {
            SiteSetting::updateOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
