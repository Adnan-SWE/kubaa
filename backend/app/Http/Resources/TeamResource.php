<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class TeamResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'designation' => $this->designation,
            'experience'  => $this->experience,
            'order'       => $this->order,

            // Bare filename stored in the DB column.
            'image'       => $this->image,

            // Images live in public/uploads/team — plain asset() call, no Storage disk.
            'image_url'   => $this->image
                ? asset('uploads/team/' . $this->image)
                : null,

            'created_at'  => $this->created_at,
            'updated_at'  => $this->updated_at,
        ];
    }
}