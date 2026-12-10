<?php // Validasi khusus unggah gambar cover (tipe file dan batas ukuran maksimal 2 MB).

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadCoverRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Wajib berupa gambar jpg, jpeg, png, atau webp dengan ukuran maksimal 2048 KB (2 MB).
            'cover' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'cover.required' => 'File gambar cover wajib diunggah.',
            'cover.file' => 'Input cover harus berupa file.',
            'cover.image' => 'File cover harus berupa gambar yang valid.',
            'cover.mimes' => 'Format gambar cover hanya boleh jpg, jpeg, png, atau webp.',
            'cover.max' => 'Ukuran gambar cover maksimal 2 MB.',
        ];
    }
}
