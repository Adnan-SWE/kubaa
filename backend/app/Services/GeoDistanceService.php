<?php

namespace App\Services;

use Illuminate\Contracts\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/**
 * Encapsulates the "Nearby Members" geographic distance feature.
 *
 * Distance is calculated with the Haversine formula directly in SQL so
 * filtering happens in the database rather than in PHP, keeping the
 * existing pagination/sorting behavior cheap even for large tables.
 */
class GeoDistanceService
{
    public const EARTH_RADIUS_KM = 6371;

    public const DEFAULT_MIN_RADIUS_KM = 0.1;
    public const DEFAULT_MAX_RADIUS_KM = 20000; // effectively "no practical limit"

    /**
     * Pull & validate latitude/longitude/radius from the request.
     *
     * Returns null when none of the three params were supplied at all —
     * meaning "nearby search" was simply not requested and callers should
     * fall back to existing behavior unchanged.
     *
     * Throws a standard Laravel ValidationException (→ 422 JSON response)
     * when the params are present but malformed, so bad/malicious input
     * never silently reaches the query builder.
     *
     * @throws ValidationException
     */
    public function resolveParamsFromRequest(Request $request): ?array
    {
        if (!$request->filled('latitude') && !$request->filled('longitude') && !$request->filled('radius')) {
            return null;
        }

        $validator = Validator::make($request->all(), [
            'latitude'  => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius'    => [
                'required',
                'numeric',
                'min:' . self::DEFAULT_MIN_RADIUS_KM,
                'max:' . self::DEFAULT_MAX_RADIUS_KM,
            ],
        ]);

        $validator->validate();

        return [
            'latitude'  => (float) $request->get('latitude'),
            'longitude' => (float) $request->get('longitude'),
            'radius'    => (float) $request->get('radius'),
        ];
    }

    /**
     * Apply the nearby-distance filter to a Member query.
     *
     * Joins the memberdetail table (needed for the coordinate columns),
     * excludes members without valid stored coordinates, computes
     * `distance_km` per row, and restricts results to the given radius.
     * Does not touch any existing select/where/orderBy already on the
     * query, so callers can freely combine it with other filters.
     */
    public function applyNearbyFilter(Builder $query, float $latitude, float $longitude, float $radiusKm): Builder
    {
        return $query->join('memberdetail', 'memberdetail.member_id', '=', 'member.member_id')
            ->whereNotNull('memberdetail.memberdetail_latitude')
            ->whereNotNull('memberdetail.memberdetail_longitude')
            ->selectRaw('member.*')
            ->selectRaw(
                '(? * acos(least(1, greatest(-1,
                    cos(radians(?)) * cos(radians(memberdetail.memberdetail_latitude)) *
                    cos(radians(memberdetail.memberdetail_longitude) - radians(?)) +
                    sin(radians(?)) * sin(radians(memberdetail.memberdetail_latitude))
                )))) AS distance_km',
                [self::EARTH_RADIUS_KM, $latitude, $longitude, $latitude]
            )
            ->havingRaw('distance_km <= ?', [$radiusKm]);
    }
}