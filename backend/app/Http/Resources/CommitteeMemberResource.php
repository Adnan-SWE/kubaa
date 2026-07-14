<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CommitteeMemberResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'                   => $this->id,
            'committee_session_id' => $this->committee_session_id,
            'member_name'          => $this->member_name,
            'designation'          => $this->designation,
            'photo_url'            => $this->photo_url,   // computed accessor
            'email'                => $this->email,
            'phone'                => $this->phone,
            'display_order'        => $this->display_order,
            'bio'                  => $this->bio,
            'social_links'         => $this->social_links ?? [],
            'is_published'         => $this->is_published,
            'session'              => new CommitteeSessionResource($this->whenLoaded('session')),
            'created_at'           => $this->created_at?->toDateTimeString(),
            'updated_at'           => $this->updated_at?->toDateTimeString(),
        ];
    }
}