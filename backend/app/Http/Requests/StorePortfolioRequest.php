<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePortfolioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'short_description' => 'required|string|max:255',
            'full_detail' => 'required|string',
            'project_date' => 'required|date',
            'project_url' => ['nullable', 'string', 'max:500', 'regex:/^(https?:\/\/\S+|\/\S*)$/'],
            'images' => 'nullable|array',
            'images.*' => 'image|max:5120',
        ];
    }

    public function messages(): array
    {
        return [
            'project_url.regex' => 'Link proyek harus diawali http://, https://, atau / (path internal).',
            'project_url.max' => 'Link proyek maksimal 500 karakter.',
        ];
    }
}
