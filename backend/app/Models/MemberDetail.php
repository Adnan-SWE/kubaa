<?php
// app/Models/MemberDetail.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MemberDetail extends Model
{
    protected $table = 'memberdetail';
    protected $primaryKey = 'memberdetail_id';
    public $timestamps = false;

    protected $fillable = [
        'member_id',
        'memberdetail_fathername',
        'memberdetail_mothername',
        'memberdetail_emergencymobile',
        'memberdetail_maritalstatus',
        'memberdetail_highetsdegree',
        'memberdetail_profession',
        'memberdetail_professionval1',
        'memberdetail_professionval2',
        'memberdetail_professionval3',
        'memberdetail_fb',
        'memberdetail_ln',
        'memberdetail_tw',
        // ✅ Academic Information — MS/PhD completion (optional)
        'memberdetail_ms_completed',
        'memberdetail_phd_completed',
        // ✅ Profession Information — current location + coordinates
        'memberdetail_current_city',
        'memberdetail_current_country',
        'memberdetail_latitude',
        'memberdetail_longitude',
    ];

    // ✅ Fixed: Remove array casts, add string casts
    protected $casts = [
        'memberdetail_professionval1' => 'string',
        'memberdetail_professionval2' => 'string',
        'memberdetail_professionval3' => 'string',
        'memberdetail_ms_completed' => 'boolean',
        'memberdetail_phd_completed' => 'boolean',
        'memberdetail_latitude' => 'float',
        'memberdetail_longitude' => 'float',
    ];

    public function member()
    {
        return $this->belongsTo(Member::class, 'member_id', 'member_id');
    }

    public function getSocialLinksAttribute()
    {
        return [
            'facebook' => $this->memberdetail_fb,
            'linkedin' => $this->memberdetail_ln,
            'twitter' => $this->memberdetail_tw,
        ];
    }

    public function getFullDetailAttribute()
    {
        return [
            'father_name' => $this->memberdetail_fathername,
            'mother_name' => $this->memberdetail_mothername,
            'emergency_mobile' => $this->memberdetail_emergencymobile,
            'marital_status' => $this->memberdetail_maritalstatus,
            'highest_degree' => $this->memberdetail_highetsdegree,
            'ms_completed' => (bool) $this->memberdetail_ms_completed,
            'phd_completed' => (bool) $this->memberdetail_phd_completed,
            'profession' => $this->memberdetail_profession,
            // ✅ Now these will show the actual text values
            'profession_details' => [
                'detail_1' => $this->memberdetail_professionval1,
                'detail_2' => $this->memberdetail_professionval2,
                'detail_3' => $this->memberdetail_professionval3,
            ],
            'current_location' => [
                'city' => $this->memberdetail_current_city,
                'country' => $this->memberdetail_current_country,
                'latitude' => $this->memberdetail_latitude,
                'longitude' => $this->memberdetail_longitude,
            ],
            'social_links' => $this->social_links,
        ];
    }
}