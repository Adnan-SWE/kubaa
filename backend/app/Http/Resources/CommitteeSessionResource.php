<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class CommitteeSessionResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id'              => $this->id,
            'title'           => $this->title,
            'session_name'    => $this->session_name,
            'start_date'      => $this->start_date?->toDateString(),
            'end_date'        => $this->end_date?->toDateString(),
            'status'          => $this->status,
            'status_override' => $this->status_override,
            'description'     => $this->description,
            'members_count'   => $this->whenCounted('members'),
            'members'         => CommitteeMemberResource::collection($this->whenLoaded('members')),
            'published_members' => CommitteeMemberResource::collection($this->whenLoaded('publishedMembers')),
            'created_at'      => $this->created_at?->toDateTimeString(),
            'updated_at'      => $this->updated_at?->toDateTimeString(),
        ];
    }
}