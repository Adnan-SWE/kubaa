<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_title'      => ['required', 'string', 'max:255'],
            'event_date'       => ['required', 'date'],
            'event_location'   => ['nullable', 'string', 'max:255'],
            'event_detail'     => ['nullable', 'string'],
            // Image is optional on update — only validated if a new file was sent.
            'event_image'      => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_image'     => ['nullable', 'boolean'],
            'event_onhomepage' => ['nullable', 'boolean'],

            // Schedule (agenda) items. schedule_id present = update existing row;
            // absent = create new row. Any existing row whose id is NOT present
            // in this array is deleted by the controller (sync behaviour).
            //
            // Time is now entered via Start/End Time pickers and stored as
            // JSON in the existing schedule_time column (see Schedule::$casts).
            // schedule_details now holds HTML produced by the RichTextEditor.
            'schedules'                     => ['nullable', 'array'],
            'schedules.*.schedule_id'       => ['nullable', 'integer'],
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