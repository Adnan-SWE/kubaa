<?php
// app/Http/Controllers/Api/MemberController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Services\GeoDistanceService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MemberController extends Controller
{
    public function __construct(private GeoDistanceService $geoDistance)
    {
    }

    public function indexPublic(Request $request)
    {
        $perPage = $request->get('per_page', 20);

        // Nearby (coordinate-based) search is entirely optional. When the
        // params aren't present this returns null and nothing below
        // changes — existing behavior is untouched.
        $nearby = $this->geoDistance->resolveParamsFromRequest($request);

        $query = Member::where('member_approved', 1)
            ->where('member_activestatus', 1)
            ->where('member_blocked', 0)
            ->with('detail');

        $this->applyDirectoryFilters($query, $request);

        if ($nearby) {
            $this->geoDistance->applyNearbyFilter($query, $nearby['latitude'], $nearby['longitude'], $nearby['radius']);
            // Closest members first when a nearby search is active.
            $query->orderBy('distance_km', 'asc');
        }

        // Members no longer sorted alphabetically — sorted by Batch (asc),
        // then Name (asc) for members sharing the same batch.
        $members = $query
            ->orderBy('member_batch', 'asc')
            ->orderBy('member_name', 'asc')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $members->through(function ($member) {
                return $this->formatPublicMember($member);
            }),
        ]);
    }

    public function showPublic($id)
    {
        $member = Member::where('member_approved', 1)
            ->where('member_activestatus', 1)
            ->where('member_blocked', 0)
            ->with('detail')
            ->find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->formatPublicMember($member),
        ]);
    }

    public function indexAuthenticated(Request $request)
    {
        $perPage = $request->get('per_page', 20);

        $nearby = $this->geoDistance->resolveParamsFromRequest($request);

        $query = Member::where('member_approved', 1)
            ->where('member_activestatus', 1)
            ->where('member_blocked', 0)
            ->with('detail');

        $this->applyDirectoryFilters($query, $request);

        if ($nearby) {
            $this->geoDistance->applyNearbyFilter($query, $nearby['latitude'], $nearby['longitude'], $nearby['radius']);
            $query->orderBy('distance_km', 'asc');
        }

        $members = $query
            ->orderBy('member_batch', 'asc')
            ->orderBy('member_name', 'asc')
            ->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $members->through(function ($member) {
                return $this->formatAuthenticatedMember($member);
            }),
        ]);
    }

    public function showAuthenticated($id)
    {
        $member = Member::where('member_approved', 1)
            ->where('member_activestatus', 1)
            ->where('member_blocked', 0)
            ->with('detail')
            ->find($id);

        if (!$member) {
            return response()->json([
                'success' => false,
                'message' => 'Member not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $this->formatAuthenticatedMember($member, true),
        ]);
    }

    /**
     * Shared filter logic for the Members Directory.
     *   - batch:    single value or comma-separated list, matched against member_batch
     *   - location: single value or comma-separated list, matched against the
     *               member's detail.memberdetail_professionval3 (case-insensitive)
     *   - search:   case-insensitive match against name, student id, or batch
     *
     * Note: the "Nearby Members" coordinate filter (latitude / longitude /
     * radius) is handled separately by GeoDistanceService — see
     * resolveParamsFromRequest()/applyNearbyFilter() in indexPublic() and
     * indexAuthenticated() — since it needs a join + HAVING clause rather
     * than a simple WHERE.
     */
    private function applyDirectoryFilters($query, Request $request)
    {
        if ($request->filled('batch')) {
            $batches = array_values(array_filter(array_map('trim', explode(',', (string) $request->get('batch')))));
            if (!empty($batches)) {
                $query->whereIn('member_batch', $batches);
            }
        }

        if ($request->filled('member_type')) {
            $query->where('member_type', $request->get('member_type'));
        }

        if ($request->filled('location')) {
            $locations = array_values(array_filter(array_map('trim', explode(',', (string) $request->get('location')))));
            if (!empty($locations)) {
                $query->whereHas('detail', function ($q) use ($locations) {
                    $q->where(function ($qq) use ($locations) {
                        foreach ($locations as $location) {
                            $qq->orWhereRaw('LOWER(memberdetail_professionval3) = ?', [strtolower($location)]);
                        }
                    });
                });
            }
        }

        if ($request->filled('search')) {
            $search = strtolower(trim((string) $request->get('search')));
            $query->where(function ($q) use ($search) {
                $q->whereRaw('LOWER(member_name) LIKE ?', ['%' . $search . '%'])
                    ->orWhereRaw('LOWER(member_studentid) LIKE ?', ['%' . $search . '%'])
                    ->orWhereRaw("LOWER(member_batch) LIKE ?", ['%' . $search . '%']);
            });
        }

        return $query;
    }

    /**
     * Public card/table fields only: Photo, Name, Student ID, Batch, Degree, Location.
     * Profession, organization, membership status, email, and phone stay behind auth.
     */
    private function formatPublicMember($member)
    {
        $data = [
            'id' => $member->member_id,
            'name' => $member->member_name,
            'batch' => $member->member_batch,
            'degree' => $member->member_degree,
            'member_studentid' => $member->member_studentid,
            'location' => $member->detail ? $member->detail->memberdetail_professionval3 : null,
            'photo' => $this->getProfilePhotoUrl($member->member_profilepic),
            'member_type' => $member->member_type,
        ];

        // Only present when a nearby-coordinates search was executed.
        if (isset($member->distance_km)) {
            $data['distance_km'] = round((float) $member->distance_km, 2);
        }

        return $data;
    }

    private function formatAuthenticatedMember($member, $withDetail = false)
    {
        $data = [
            'id' => $member->member_id,
            'student_id' => $member->member_studentid,
            'name' => $member->member_name,
            'batch' => $member->member_batch,
            'degree' => $member->member_degree,
            'designation' => $member->detail ? $member->detail->memberdetail_professionval1 : null,
            'organization' => $member->detail ? $member->detail->memberdetail_professionval2 : null,
            'location' => $member->detail ? $member->detail->memberdetail_professionval3 : null,
            'photo' => $this->getProfilePhotoUrl($member->member_profilepic),
            'membership_status' => $this->getMembershipStatusLabel($member),
            'email' => $member->member_email,
            'phone' => $member->member_mobile,
            'gender' => $member->member_gender,
            'dob' => $member->member_dob?->format('Y-m-d'),
            'blood_group' => $member->member_bloodgroup,
            'is_active' => $member->is_active,
            'is_membership_valid' => $member->is_membership_valid,
        ];

        if ($withDetail && $member->detail) {
            $data['detail'] = [
                'father_name' => $member->detail->memberdetail_fathername,
                'mother_name' => $member->detail->memberdetail_mothername,
                'emergency_mobile' => $member->detail->memberdetail_emergencymobile,
                'marital_status' => $member->detail->memberdetail_maritalstatus,
                'highest_degree' => $member->detail->memberdetail_highetsdegree,
                'profession' => $member->detail->memberdetail_profession,
                'social_links' => [
                    'facebook' => $member->detail->memberdetail_fb,
                    'linkedin' => $member->detail->memberdetail_ln,
                    'twitter' => $member->detail->memberdetail_tw,
                ],
            ];
        }

        // Only present when a nearby-coordinates search was executed.
        if (isset($member->distance_km)) {
            $data['distance_km'] = round((float) $member->distance_km, 2);
        }

        return $data;
    }

    private function getProfilePhotoUrl($filename)
    {
        if (!$filename) {
            return null;
        }

        $path = 'profile/' . $filename;
        if (Storage::disk('public')->exists($path)) {
            return asset('storage/' . $path);
        }

        return null;
    }

    /**
     * Get membership status label
     * Uses both member_type AND member_membershipstatus
     */
    private function getMembershipStatusLabel($member)
    {
        // Check member_membershipstatus first
        if ($member->member_membershipstatus == -1) {
            return 'Pending Payment';
        }

        if ($member->member_membershipstatus == 0) {
            return 'Membership Expired';
        }

        if ($member->member_membershipstatus == 1) {
            // Check member_type
            if ($member->member_type == 100) {
                return 'Lifetime Membership';
            }
            if ($member->member_type == 99) {
                // Check expiry date
                if ($member->member_expiredate && now()->greaterThan($member->member_expiredate)) {
                    return 'Membership Expired';
                }
                return 'Yearly Membership';
            }
            return 'Active Membership';
        }

        return 'Unknown';
    }
}