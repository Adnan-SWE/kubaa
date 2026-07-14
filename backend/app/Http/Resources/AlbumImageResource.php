<?php
// app/Http/Resources/AlbumImageResource.php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AlbumImageResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'         => $this->image_id,
            'album_id'   => $this->album_id,
            'url'        => $this->image_url,      // full public URL via accessor
            'title'      => $this->image_title,
            'sort_order' => $this->sort_order,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}