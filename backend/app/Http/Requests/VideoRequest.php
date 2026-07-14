<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class VideoRequest extends FormRequest
{
    /**
     * Authorisation is handled by the auth:sanctum middleware on the route,
     * so every authenticated admin user is allowed to submit this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validation rules.
     *
     * Works for both create and update — `thumbnail` stays optional on
     * update because the user may choose not to replace an existing image.
     */
    public function rules(): array
    {
        return [
            'title'      => ['required', 'string', 'max:255'],
            'sub_title'  => ['nullable', 'string', 'max:255'],
            'link'       => ['required', 'string', 'max:500', 'url'],
            'tag'        => ['nullable', 'string', 'max:100'],
            'date'       => ['nullable', 'date'],
            'sort_order' => ['nullable', 'integer', 'min:0'],

            // 4MB max, image only. Sent as multipart when present.
            'thumbnail'        => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],

            // Sent by the update form when the user removes the existing
            // thumbnail without uploading a new one.
            'remove_thumbnail' => ['nullable', 'boolean'],
        ];
    }

    /**
     * Custom validation messages.
     */
    public function messages(): array
    {
        return [
            'title.required'      => 'The video title is required.',
            'link.required'       => 'A video link (YouTube/Vimeo URL) is required.',
            'link.url'            => 'The video link must be a valid URL.',
            'date.date'           => 'Please provide a valid date.',
            'thumbnail.image'     => 'The thumbnail must be an image file.',
            'thumbnail.mimes'     => 'The thumbnail must be a JPG, JPEG, PNG or WEBP file.',
            'thumbnail.max'       => 'The thumbnail may not be larger than 4MB.',
            'sort_order.integer'  => 'Sort order must be a whole number.',
        ];
    }
}