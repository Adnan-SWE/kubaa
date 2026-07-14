<?php
// app/Http/Resources/AlbumResource.php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AlbumResource extends JsonResource
{
    public function toArray($request): array
    {
        // Resolve album type data defensively — covers any column naming convention
        $typeData = null;
        if ($this->relationLoaded('type') && $this->type) {
            $t = $this->type;
            $typeData = [
                'id'   => $t->albumtype_id ?? $t->id ?? null,
                'name' => $t->albumtype_title ?? $t->name ?? $t->title ?? null,
            ];
        }

        return [
            'id'          => $this->album_id,
            'title'       => $this->album_title,
            'type_id'     => $this->albumtype_id,
            'type'        => $typeData,

            'date'        => $this->album_date?->format('Y-m-d'),
            'description' => $this->album_details,
            'cover_url'   => $this->cover_url,         // from accessor on Album model

            // withCount('images') populates images_count; fallback to a live count
            'image_count' => $this->when(
                array_key_exists('images_count', $this->resource->getAttributes()),
                fn() => (int) $this->images_count,
                fn() => $this->images()->count()
            ),

            'images'      => AlbumImageResource::collection($this->whenLoaded('images')),

            'created_at'  => $this->add_date?->toISOString(),
            'updated_at'  => $this->update_date?->toISOString(),
        ];
    }
}