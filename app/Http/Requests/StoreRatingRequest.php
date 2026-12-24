<?php // Validasi input skor bintang (1 sampai 5) dan ulasan singkat pada fitur rating.

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreRatingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'score' => ['required', 'integer', 'min:1', 'max:5'],
            'review' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'score.required' => 'Nilai rating bintang wajib dipilih.',
            'score.integer' => 'Nilai rating harus berupa angka bulat.',
            'score.min' => 'Rating minimal 1 bintang.',
            'score.max' => 'Rating maksimal 5 bintang.',
            'review.max' => 'Ulasan singkat maksimal 500 karakter.',
        ];
    }
}
