<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePortfolioRequest;
use App\Http\Requests\UpdatePortfolioRequest;
use App\Http\Resources\PortfolioResource;
use App\Models\Portfolio;
use App\Models\PortfolioImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * CRUD portofolio proyek beserta galeri gambarnya.
 *
 * Relasi: Portfolio 1—N PortfolioImage. Saat portofolio dihapus, gambar
 * di database (cascade) dan file di disk `public` ikut dibersihkan.
 */
class PortfolioController extends Controller
{
    /**
     * Daftar portofolio terbaru beserta gambarnya.
     */
    public function index()
    {
        return PortfolioResource::collection(Portfolio::with('images')->latest()->get());
    }

    public function show($idOrSlug)
    {
        $portfolio = is_numeric($idOrSlug)
            ? Portfolio::with('images')->find($idOrSlug)
            : Portfolio::with('images')->where('slug', $idOrSlug)->first();

        if (! $portfolio) {
            return response()->json(['message' => 'Portofolio tidak ditemukan'], 404);
        }

        return new PortfolioResource($portfolio);
    }

    /**
     * Buat portofolio baru dan unggah galeri gambar (opsional).
     */
    public function store(StorePortfolioRequest $request)
    {
        $validated = $request->validated();

        $portfolio = Portfolio::create([
            'title' => $validated['title'],
            'slug' => Portfolio::generateSlug($validated['title']),
            'short_description' => $validated['short_description'],
            'full_detail' => $validated['full_detail'],
            'project_date' => $validated['project_date'],
            'project_url' => $validated['project_url'] ?? null,
        ]);

        $this->storeImages($request, $portfolio);

        return response()->json([
            'message' => 'Portofolio berhasil dibuat',
            'data' => new PortfolioResource($portfolio->load('images')),
        ], 201);
    }

    /**
     * Perbarui data portofolio, tambah gambar baru, dan hapus gambar terpilih.
     */
    public function update(UpdatePortfolioRequest $request, $id)
    {
        $portfolio = Portfolio::with('images')->find($id);

        if (! $portfolio) {
            return response()->json(['message' => 'Portofolio tidak ditemukan'], 404);
        }

        $validated = $request->validated();

        if (isset($validated['title']) && $validated['title'] !== $portfolio->title) {
            $portfolio->slug = Portfolio::generateSlug($validated['title'], $portfolio->id);
        }

        $portfolio->fill(array_intersect_key(
            $validated,
            array_flip(['title', 'short_description', 'full_detail', 'project_date', 'project_url'])
        ))->save();

        if (! empty($validated['deleted_image_ids'])) {
            $images = PortfolioImage::where('portfolio_id', $portfolio->id)
                ->whereIn('id', $validated['deleted_image_ids'])
                ->get();

            foreach ($images as $image) {
                Storage::disk('public')->delete($image->image_path);
                $image->delete();
            }
        }

        $this->storeImages($request, $portfolio);

        return response()->json([
            'message' => 'Portofolio berhasil diupdate',
            'data' => new PortfolioResource($portfolio->load('images')),
        ], 200);
    }

    /**
     * Hapus portofolio beserta seluruh file gambarnya.
     */
    public function destroy($id)
    {
        $portfolio = Portfolio::with('images')->find($id);

        if (! $portfolio) {
            return response()->json(['message' => 'Portofolio tidak ditemukan'], 404);
        }

        foreach ($portfolio->images as $image) {
            Storage::disk('public')->delete($image->image_path);
        }

        $portfolio->delete();

        return response()->json(['message' => 'Portofolio berhasil dihapus'], 200);
    }

    /**
     * Simpan setiap file pada field `images[]` ke disk public dan catat ke DB.
     */
    private function storeImages(Request $request, Portfolio $portfolio): void
    {
        if (! $request->hasFile('images')) {
            return;
        }

        foreach ($request->file('images') as $file) {
            $path = $file->store('portfolios', 'public');

            $portfolio->images()->create([
                'image_path' => $path,
            ]);
        }
    }
}
