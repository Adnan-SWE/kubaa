<?php
// app/Http/Resources/NewsResource.php
//
// NOTE: this file wasn't included in the files you shared originally, so
// this is a reconstruction based on the fields News.jsx / NewsDetails.jsx
// actually read off the API response (id, title, description,
// published_date, image_url, created_at). If your real NewsResource has
// more fields (author, category, etc.) just keep them.
//
// `slug` has now been added below for the SEO-friendly News Details
// feature — every News response includes it so the frontend can build
// `/news/{slug}` links instead of `/news/{id}`.

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class NewsResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'             => $this->id,
            'title'          => $this->title,
            'slug'           => $this->slug,
            'description'    => $this->description,
            'published_date' => $this->published_date,

            // Bare filename, in case any caller needs it directly.
            'image'          => $this->image,

            // THE FIX: images now live in public/uploads/news (no Storage
            // disk, no symlink), so the URL is a plain asset() call.
            'image_url'      => $this->image
                ? asset('uploads/news/' . $this->image)
                : null,

            'created_at'     => $this->created_at,
            'updated_at'     => $this->updated_at,
        ];
    }
}