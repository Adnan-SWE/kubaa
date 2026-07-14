<?php

namespace App\Http\Requests;

use App\Support\YouTubeHelper;
use Illuminate\Foundation\Http\FormRequest;

class StoreActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Gate checks are handled by middleware/policy
    }

    public function rules(): array
    {
        return [
            'activities_title'      => ['required', 'string', 'max:255'],
            'activities_date'       => ['required', 'date_format:Y-m-d'],
            'activities_details'    => ['required', 'string'],   // longtext NOT NULL
            'activities_onhomepage' => ['sometimes', 'boolean'], // tinyint(1) NOT NULL — defaults to 0 below
            'image'                 => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:4096'], // also used as the podcast thumbnail

            // ── KUBAA Podcast fields ─────────────────────────────────────
            'youtube_link' => [
                'nullable', 'string', 'max:500', 'url',
                function ($attribute, $value, $fail) {
                    if ($value && !YouTubeHelper::isValidYouTubeUrl($value)) {
                        $fail('Please provide a valid YouTube link (watch, youtu.be, embed, or shorts URL).');
                    }
                },
            ],
            'sub_title'  => ['nullable', 'string', 'max:255'],
            'tag'        => ['nullable', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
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
     */
    public function validated($key = null, $default = null): array
    {
        $data = parent::validated($key, $default);

        // Normalize the boolean flag — checkboxes arrive as '1'/'0'/null
        $data['activities_onhomepage'] = isset($data['activities_onhomepage'])
            ? (bool) $data['activities_onhomepage']
            : false;

        return $data;
    }
}