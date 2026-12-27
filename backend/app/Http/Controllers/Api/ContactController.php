<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactRequest;
use App\Http\Resources\ContactResource;
use App\Models\Contact;
use App\Models\ContactReply;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

/**
 * Formulir kontak publik dan inbox pesan untuk admin.
 *
 * - Publik: POST /api/contact (rate limit 10 request/menit)
 * - Admin: list terpaginasi, filter `unread=1`, tandai dibaca, hapus
 */
class ContactController extends Controller
{
    /**
     * Simpan pesan baru dari pengunjung dengan status awal belum dibaca.
     */
    public function store(ContactRequest $request)
    {
        $validated = $request->validated();

        $contact = Contact::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'subject' => $validated['subject'] ?? null,
            'message' => $validated['message'],
        ]);

        return response()->json([
            'message' => 'Pesan berhasil dikirim',
            'data' => new ContactResource($contact),
        ], 201);
    }

    /**
     * Inbox admin: daftar pesan terbaru, mendukung paginasi & filter unread.
     */
    public function index(Request $request)
    {
        $perPage = min(max((int) $request->query('per_page', 10), 1), 100);

        $query = Contact::with('replies')->latest('created_at');

        if ($request->boolean('unread')) {
            $query->where('is_read', false);
        }

        return ContactResource::collection($query->paginate($perPage));
    }

    /**
     * Tandai satu pesan sebagai sudah dibaca (idempoten).
     */
    public function markAsRead($id)
    {
        $contact = Contact::find($id);

        if (! $contact) {
            return response()->json(['message' => 'Pesan tidak ditemukan'], 404);
        }

        if (! $contact->is_read) {
            $contact->update(['is_read' => true]);
        }

        return response()->json([
            'message' => 'Pesan ditandai sudah dibaca',
            'data' => new ContactResource($contact),
        ]);
    }

    /**
     * Balas pesan kontak: simpan balasan dan kirim email ke pengirim.
     */
    public function reply(Request $request, $id)
    {
        $contact = Contact::find($id);

        if (! $contact) {
            return response()->json(['message' => 'Pesan tidak ditemukan'], 404);
        }

        $validated = $request->validate([
            'message' => 'required|string|max:5000',
        ], [
            'message.required' => 'Mohon tuliskan balasan.',
            'message.max' => 'Balasan terlalu panjang (maksimal 5.000 karakter).',
        ]);

        $reply = ContactReply::create([
            'contact_id' => $contact->id,
            'body' => $validated['message'],
        ]);

        if (! $contact->is_read) {
            $contact->update(['is_read' => true]);
        }

        $subject = $contact->subject
            ? 'Balasan: ' . $contact->subject
            : 'Balasan dari ' . config('app.name');

        $emailSent = true;
        try {
            Mail::raw($validated['message'], function ($mail) use ($contact, $subject) {
                $mail->to($contact->email, $contact->name)
                    ->subject($subject);
            });
        } catch (\Throwable $e) {
            $emailSent = false;
            \Illuminate\Support\Facades\Log::warning('Gagal mengirim email balasan kontak', [
                'contact_id' => $contact->id,
                'error' => $e->getMessage(),
            ]);
        }

        return response()->json([
            'message' => $emailSent
                ? 'Balasan berhasil dikirim'
                : 'Balasan tersimpan, tetapi email gagal dikirim (cek konfigurasi SMTP).',
            'email_sent' => $emailSent,
            'data' => $reply,
        ], 201);
    }

    /**
     * Hapus satu pesan dari inbox.
     */
    public function destroy($id)
    {
        $contact = Contact::find($id);

        if (! $contact) {
            return response()->json(['message' => 'Pesan tidak ditemukan'], 404);
        }

        $contact->delete();

        return response()->json(['message' => 'Pesan berhasil dihapus']);
    }
}
