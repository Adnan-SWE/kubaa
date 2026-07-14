<?php

namespace App\Http\Resources;

use App\Support\YouTubeHelper;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ActivityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->activities_id,
            'title'         => $this->activities_title,
            'date'          => $this->activities_date
                ? $this->activities_date->format('Y-m-d')
                : null,
            'on_homepage'   => (bool) $this->activities_onhomepage,
            'details'       => $this->activities_details,
            'image'         => $this->activities_image,
            'image_url'     => $this->activities_image
                ? asset('activities/' . $this->activities_image)
                : null,

            // ── KUBAA Podcast fields ─────────────────────────────────────
            // Single image field (`activities_image`) doubles as the
            // podcast thumbnail — no separate thumbnail upload/column.
            // Falls back to YouTube's own hosted thumbnail if no image
            // was uploaded but a YouTube link is set.
            'youtube_link'  => $this->youtube_link,
            'embed_url'     => YouTubeHelper::toEmbedUrl($this->youtube_link),
            'sub_title'     => $this->sub_title,
            'tag'           => $this->tag,
            'sort_order'    => $this->sort_order ?? 0,
            'thumbnail_url' => $this->activities_image
                ? asset('activities/' . $this->activities_image)
                : YouTubeHelper::fallbackThumbnail($this->youtube_link),

            'add_by'        => $this->add_by,
            'add_date'      => $this->add_date
                ? $this->add_date->toDateTimeString()
                : null,
            'update_by'     => $this->update_by,
            'update_date'   => $this->update_date
                ? $this->update_date->toDateTimeString()
                : null,
        ];
    }
}