<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi formulir kontak/pelaporan dari halaman publik.
 *
 * Aturan utama:
 * - name, email, message wajib diisi;
 * - phone dan subject opsional;
 * - field honeypot `website` harus kosong (prohibited) untuk menahan bot.
 */
class ContactRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'nullable|string|max:50',
            'subject' => 'nullable|string|max:255',
            'message' => 'required|string|max:5000',
            'website' => 'prohibited',
        ];
    }

    /**
     * Pesan validasi yang ramah pengguna, bukan pesan teknis bawaan Laravel.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Mohon isi nama Anda agar kami tahu harus memanggil siapa.',
            'name.max' => 'Nama terlalu panjang (maksimal 255 karakter).',
            'email.required' => 'Mohon isi alamat email agar kami bisa membalas pesan Anda.',
            'email.email' => 'Format email belum tepat. Contoh: nama@perusahaan.com.',
            'email.max' => 'Alamat email terlalu panjang (maksimal 255 karakter).',
            'phone.max' => 'Nomor telepon terlalu panjang (maksimal 50 karakter).',
            'subject.max' => 'Subjek terlalu panjang (maksimal 255 karakter).',
            'message.required' => 'Mohon tuliskan pesan Anda agar kami bisa membantu dengan tepat.',
            'message.max' => 'Pesan terlalu panjang (maksimal 5.000 karakter).',
            'website.prohibited' => 'Pesan tidak dapat diproses.',
        ];
    }

    /**
     * Nama atribut yang ditampilkan pada pesan validasi.
     */
    public function attributes(): array
    {
        return [
            'name' => 'nama',
            'email' => 'email',
            'phone' => 'telepon',
            'subject' => 'subjek',
            'message' => 'pesan',
        ];
    }
}
