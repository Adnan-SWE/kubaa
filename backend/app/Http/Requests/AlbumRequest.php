<?php
// app/Http/Requests/AlbumRequest.php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AlbumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // Both store (POST /albums) and update (POST /albums/{id}/update) flow through here.
        // On update, title and type become optional so a partial edit doesn't wipe fields.
        $isUpdate = $this->routeIs('albums.update') || $this->input('_is_update') === '1';

        return [
            // Core album fields
            'album_title'    => [$isUpdate ? 'sometimes' : 'required', 'string', 'max:255'],
            'albumtype_id'   => [$isUpdate ? 'sometimes' : 'required', 'integer'],
            'album_date'     => ['nullable', 'date'],
            'album_details'  => ['nullable', 'string', 'max:10000'],

            // Cover image
            'album_image'    => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'remove_cover'   => ['nullable', 'boolean'],

            // Gallery images (create only — up to 50 files)
            'images'         => ['nullable', 'array', 'max:50'],
            'images.*'       => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_titles'   => ['nullable', 'array'],
            'image_titles.*' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'album_title.required'  => 'Album title is required.',
            'albumtype_id.required' => 'Please select an album type.',
            'images.*.image'        => 'Each gallery file must be a valid image.',
            'images.*.mimes'        => 'Gallery images must be JPG, PNG or WebP.',
            'images.*.max'          => 'Each gallery image may not exceed 5 MB.',
            'album_image.max'       => 'Cover image may not exceed 5 MB.',
        ];
    }
}