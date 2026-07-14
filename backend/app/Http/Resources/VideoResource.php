<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VideoResource extends JsonResource
{
    /**
     * Transform the resource into an array consumed by both the admin
     * React panel and the public frontend.
     */
    public function toArray(Request $request): array
    {
        return [
            'video_id'      => $this->video_id,
            'thumbnail'     => $this->thumbnail,        // raw filename (admin form needs this)
            'thumbnail_url' => $this->thumbnail_url,     // ready-to-use <img src>
            'link'          => $this->link,
            'title'         => $this->title,
            'sub_title'     => $this->sub_title,
            'tag'           => $this->tag,
            'date'          => optional($this->date)->format('Y-m-d'),
            'sort_order'    => $this->sort_order,
            'add_by'        => $this->add_by,
            'add_date'      => optional($this->add_date)->toDateTimeString(),
            'update_by'     => $this->update_by,
            'update_date'   => optional($this->update_date)->toDateTimeString(),
            'created_at'    => optional($this->created_at)->toDateTimeString(),
            'updated_at'    => optional($this->updated_at)->toDateTimeString(),
        ];
    }
}