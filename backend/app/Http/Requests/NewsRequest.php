<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NewsRequest extends FormRequest
{
    /**
     * Any authenticated user (admin) can manage news.
     * The public listing routes do not use this request class.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validation rules — identical contract for both store and update.
     *
     * On update we skip the unique check on the current record's ID and
     * make the image optional (so existing images are preserved when the
     * user edits other fields without re-uploading).
     */
    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH')
                    || $this->input('_method') === 'PUT';

        return [
            'title'          => ['required', 'string', 'max:255'],
            'description'    => ['nullable', 'string'],
            'published_date' => ['nullable', 'date'],

            // Slug is optional on both create and update — when omitted,
            // the controller auto-generates one from the title via
            // News::generateUniqueSlug(). When the admin DOES supply one
            // (e.g. a manual "edit URL" field in the form), it must be a
            // clean URL segment and unique across the table.
            'slug' => [
                'nullable',
                'string',
                'max:255',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('news', 'slug')->ignore($this->route('news')),
            ],

            // Image is required on creation; optional on update
            'image' => array_filter([
                $isUpdate ? 'nullable' : 'required',
                'file',
                'image',
                'mimes:jpeg,png,jpg,gif,webp',
                'max:4096', // 4 MB
            ]),

            // Explicit removal flag sent by the React ImageUploader component
            'remove_image'   => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'       => 'A title is required.',
            'title.max'            => 'Title may not exceed 255 characters.',
            'slug.regex'           => 'Slug may only contain lowercase letters, numbers, and hyphens (e.g. annual-general-meeting-2026).',
            'slug.unique'          => 'This slug is already in use by another article.',
            'image.image'          => 'The uploaded file must be an image.',
            'image.mimes'          => 'Accepted image formats: jpeg, png, jpg, gif, webp.',
            'image.max'            => 'Image size must not exceed 4 MB.',
            'published_date.date'  => 'Please provide a valid date.',
        ];
    }

    /**
     * Map the incoming 'created_at' field (sent from the React date picker)
     * to 'published_date' so we can store it in the correct column.
     *
     * The model's fillable uses 'published_date'; the frontend form uses
     * 'created_at' as the field name (displaying the publish date as date).
     */
    protected function prepareForValidation(): void
    {
        // If the client sends 'created_at' as the date field, store it in
        // 'published_date'.  We never allow the client to manually set the
        // Eloquent created_at / updated_at timestamps.
        if ($this->has('created_at') && !$this->has('published_date')) {
            $this->merge([
                'published_date' => $this->input('created_at') ?: null,
            ]);
        }
    }
}