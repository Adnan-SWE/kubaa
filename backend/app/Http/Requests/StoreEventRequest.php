<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Access is already gated by the auth:sanctum + permission middleware
        // on the route, same as the rest of the admin CRUD modules.
        return true;
    }

    public function rules(): array
    {
        return [
            'event_title'      => ['required', 'string', 'max:255'],
            'event_date'       => ['required', 'date'],
            'event_location'   => ['nullable', 'string', 'max:255'],
            'event_detail'     => ['nullable', 'string'],
            'event_image'      => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'event_onhomepage' => ['nullable', 'boolean'],

            // Schedule (agenda) items, sent as schedules[N][field] via FormData
            // so PHP/Laravel parses them into a real array automatically.
            //
            // Time is now entered via Start/End Time pickers instead of a
            // free-text field, and is stored as JSON in the existing
            // schedule_time column (see Schedule::$casts). schedule_details
            // now holds HTML produced by the RichTextEditor.
            'schedules'                     => ['nullable', 'array'],
            'schedules.*.schedule_title'    => ['required', 'string', 'max:255'],
            'schedules.*.start_time'        => ['required', 'date_format:H:i'],
            'schedules.*.end_time'          => ['required', 'date_format:H:i', 'after:schedules.*.start_time'],
            'schedules.*.schedule_details'  => ['nullable', 'string'],
        ];
    }

    public function messages(): array
    {
        return [
            'schedules.*.start_time.required'    => 'Start time is required for each schedule item.',
            'schedules.*.start_time.date_format'  => 'Start time must be a valid time.',
            'schedules.*.end_time.required'      => 'End time is required for each schedule item.',
            'schedules.*.end_time.date_format'    => 'End time must be a valid time.',
            'schedules.*.end_time.after'         => 'End time must be after the start time.',
        ];
    }
}