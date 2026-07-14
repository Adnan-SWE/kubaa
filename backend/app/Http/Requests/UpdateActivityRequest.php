<?php

namespace App\Http\Requests;

use App\Support\YouTubeHelper;
use Illuminate\Foundation\Http\FormRequest;

/**
 * NOTE: This file was referenced by ActivityController (`use App\Http\Requests\UpdateActivityRequest;`)
 * but wasn't among the files shared for this task. It's rebuilt here to mirror
 * StoreActivityRequest's conventions exactly. If your project already has a
 * different UpdateActivityRequest, merge the `youtube_link`, `sub_title`,
 * `tag`, and `sort_order` rules below into it instead of overwriting your
 * existing file.
 */
class UpdateActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Gate checks are handled by middleware/policy
    }

    public function rules(): array
    {
        return [
            'activities_title'      => ['sometimes', 'required', 'string', 'max:255'],
            'activities_date'       => ['sometimes', 'required', 'date_format:Y-m-d'],
            'activities_details'    => ['sometimes', 'required', 'string'],
            'activities_onhomepage' => ['sometimes', 'boolean'],
            'image'                 => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:4096'], // also used as the podcast thumbnail
            'remove_image'          => ['nullable', 'boolean'],

            // ── KUBAA Podcast fields ─────────────────────────────────────
            'youtube_link' => [
                'nullable', 'string', 'max:500', 'url',
                function ($attribute, $value, $fail) {
                    if ($value && !YouTubeHelper::isValidYouTubeUrl($value)) {
                        $fail('Please provide a valid YouTube link (watch, youtu.be, embed, or shorts URL).');
                    }
                },
            ],
            'sub_title'        => ['nullable', 'string', 'max:255'],
            'tag'              => ['nullable', 'string', 'max:100'],
            'sort_order'       => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function attributes(): array
    {
        return [
            'activities_title'      => 'title',
            'activities_date'       => 'date',
            'activities_details'    => 'details',
            'activities_onhomepage' => 'show on homepage',
            'image'                 => 'image',
            'youtube_link'          => 'YouTube link',
            'sub_title'             => 'subtitle',
            'tag'                   => 'tag',
            'sort_order'            => 'sort order',
        ];
    }

    /**
     * Map flat request fields to model column names after validation.
     * Only normalizes the homepage flag when it was actually submitted,
     * so partial updates don't accidentally reset it to false.
     */
    public function validated($key = null, $default = null): array
    {
        $data = parent::validated($key, $default);

        if (array_key_exists('activities_onhomepage', $data)) {
            $data['activities_onhomepage'] = (bool) $data['activities_onhomepage'];
        }

        return $data;
    }
}