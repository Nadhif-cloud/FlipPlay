<?php // Validasi input saat user membuat atau mengubah nama folder koleksi pribadi.

namespace App\Http\Requests;

use App\Models\CollectionFolder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCollectionFolderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $folderParam = $this->route('folder');
        $folderId = $folderParam instanceof CollectionFolder ? $folderParam->id : $folderParam;
        $userId = auth('api')->id();
        $isPartial = $this->isMethod('PATCH');
        $presence = $isPartial ? ['sometimes', 'required'] : ['required'];

        return [
            // Nama folder harus unik per akun user yang sedang login.
            'name' => [
                ...$presence,
                'string',
                'max:100',
                Rule::unique('collection_folders', 'name')
                    ->where(fn ($query) => $query->where('user_id', $userId))
                    ->ignore($folderId),
            ],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama folder koleksi wajib diisi.',
            'name.max' => 'Nama folder maksimal 100 karakter.',
            'name.unique' => 'Anda sudah memiliki folder dengan nama tersebut.',
            'description.max' => 'Deskripsi folder maksimal 255 karakter.',
        ];
    }
}
