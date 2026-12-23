<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePageRequest;
use App\Http\Requests\UpdatePageRequest;
use App\Http\Resources\PageResource;
use App\Models\Page;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

/**
 * CRUD halaman statis (mis. About).
 *
 * - Publik: GET /api/pages/{slug}
 * - Admin: GET/POST/PUT/DELETE /api/admin/pages (butuh token Sanctum)
 *
 * Slug dibuat otomatis dari judul dan unik; gambar disimpan di disk `public`.
 */
class PageController extends Controller
{
    /**
     * Daftar semua halaman (dipakai panel admin / halaman publik dinamis).
     */
    public function index()
    {
        return PageResource::collection(Page::latest()->get());
    }

    /**
     * Mendukung pencarian berdasarkan slug (publik) maupun id (admin).
     */
    public function show($idOrSlug)
    {
        $page = is_numeric($idOrSlug)
            ? Page::find($idOrSlug)
            : Page::where('slug', $idOrSlug)->first();

        if (! $page) {
            return response()->json(['message' => 'Halaman tidak ditemukan'], 404);
        }

        return new PageResource($page);
    }

    /**
     * Buat halaman baru dengan slug otomatis.
     */
    public function store(StorePageRequest $request)
    {
        $validated = $request->validated();

        $page = Page::create([
            'title' => $validated['title'],
            'slug' => Page::generateSlug($validated['title']),
            'content' => $validated['content'],
            'image' => $request->hasFile('image')
                ? $request->file('image')->store('pages', 'public')
                : null,
        ]);

        return response()->json([
            'message' => 'Halaman berhasil dibuat',
            'data' => new PageResource($page),
        ], 201);
    }

    /**
     * Perbarui halaman; slug ikut diperbarui bila judul berubah.
     */
    public function update(UpdatePageRequest $request, $id)
    {
        $page = Page::find($id);

        if (! $page) {
            return response()->json(['message' => 'Halaman tidak ditemukan'], 404);
        }

        $validated = $request->validated();

        if (isset($validated['title']) && $validated['title'] !== $page->title) {
            $page->slug = Page::generateSlug($validated['title'], $page->id);
            $page->title = $validated['title'];
        }

        if (isset($validated['content'])) {
            $page->content = $validated['content'];
        }

        if ($request->hasFile('image')) {
            if ($page->image) {
                Storage::disk('public')->delete($page->image);
            }
            $page->image = $request->file('image')->store('pages', 'public');
        } elseif ($request->boolean('remove_image') && $page->image) {
            Storage::disk('public')->delete($page->image);
            $page->image = null;
        }

        $page->save();

        return response()->json([
            'message' => 'Halaman berhasil diupdate',
            'data' => new PageResource($page),
        ], 200);
    }

    /**
     * Hapus halaman beserta file gambarnya.
     */
    public function destroy($id)
    {
        $page = Page::find($id);

        if (! $page) {
            return response()->json(['message' => 'Halaman tidak ditemukan'], 404);
        }

        if ($page->image) {
            Storage::disk('public')->delete($page->image);
        }

        $page->delete();

        return response()->json(['message' => 'Halaman berhasil dihapus'], 200);
    }
}
