<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\RoleController;
use App\Http\Controllers\API\PermissionController;
use App\Http\Controllers\API\ClientController;
use App\Http\Controllers\API\NewsController;
use App\Http\Controllers\API\SliderController;
use App\Http\Controllers\API\EventController;
use App\Http\Controllers\API\ContactController;
use App\Http\Controllers\API\MessageController;
use App\Http\Controllers\API\TeamController;
use App\Http\Controllers\API\AlbumController;
use App\Http\Controllers\API\AlbumTypeController;
use App\Http\Controllers\API\VideoController;
use App\Http\Controllers\API\ActivityController;
use App\Http\Controllers\API\NewsletterController;
use App\Http\Controllers\API\ProfileController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminDonationController;
use App\Http\Controllers\Api\AdminMemberController;
use App\Http\Controllers\Api\AdminOfflinePaymentController;
use App\Http\Controllers\Api\AdminPaymentController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\MemberAuthController;
use App\Http\Controllers\Api\MemberController;
use App\Http\Controllers\Api\MemberDashboardController;
use App\Http\Controllers\Api\MemberPublicationController;
use App\Http\Controllers\Api\PaymentCallbackController;
use App\Http\Controllers\Api\PaymentInitiationController;
use App\Http\Controllers\Api\SslTransactionController;
use App\Http\Controllers\API\CommitteeSessionController;
use App\Http\Controllers\API\CommitteeMemberController;
use App\Http\Controllers\API\MembershipUpgradeController;
use App\Http\Controllers\Api\NotificationController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Architecture:
|   /api/auth/*          — admin authentication (login / register / logout)
|   /api/member/auth/*   — member authentication (register / login / etc.)
|   /api/public/*        — open endpoints for the React frontend (no auth)
|   /api/donation/*      — public donation initiation & callbacks
|   /api/*               — protected admin routes (auth:sanctum)
|   /api/member/*        — protected member routes (auth:sanctum)
|   /api/admin/*         — admin-only management routes (auth:sanctum)
|
*/

// ══════════════════════════════════════════════════════════════════════════
//  ADMIN AUTH
// ══════════════════════════════════════════════════════════════════════════

Route::get('admin/dashboard/overview', [AdminDashboardController::class, 'overview']);

Route::prefix('auth')->group(function () {
    Route::post('login',    [AuthController::class, 'login']);
    Route::post('register', [AuthController::class, 'register']);
});

// ══════════════════════════════════════════════════════════════════════════
//  MEMBER AUTH  —  For alumni members (frontend users)
// ══════════════════════════════════════════════════════════════════════════
Route::prefix('member')->group(function () {
    // Public routes – no auth
    Route::prefix('auth')->group(function () {
        Route::post('register',        [MemberAuthController::class, 'register']);
        Route::post('login',           [MemberAuthController::class, 'login']);
        Route::post('verify-otp',      [MemberAuthController::class, 'verifyOtp']);
        Route::post('resend-otp',      [MemberAuthController::class, 'resendOtp']);
        // Route::post('forgot-password', [MemberAuthController::class, 'forgotPassword']);
        // Route::post('reset-password',  [MemberAuthController::class, 'resetPassword']);
    });

    // Protected member routes
    Route::middleware(['auth:sanctum'])->group(function () {
        Route::prefix('auth')->group(function () {
            Route::post('logout',          [MemberAuthController::class, 'logout']);
            Route::get('me',               [MemberAuthController::class, 'me']);
            Route::put('profile',          [MemberAuthController::class, 'updateProfile']);
            Route::post('upload-photo',    [MemberAuthController::class, 'uploadPhoto']);
            Route::post('change-password', [MemberAuthController::class, 'changePassword']);
        });

        Route::get('dashboard',              [MemberDashboardController::class, 'index']);
        Route::get('membership/status',      [MemberDashboardController::class, 'membershipStatus']);
        Route::get('payment/history',        [MemberDashboardController::class, 'paymentHistory']);

        // ── Notifications (member) ─────────────────────────────────────
        Route::get('notifications',                    [NotificationController::class, 'memberIndex']);
        Route::get('notifications/unread-count',       [NotificationController::class, 'unreadCount']);
        Route::post('notifications/read-all',          [NotificationController::class, 'markAllRead']);
        Route::post('notifications/{id}/read',         [NotificationController::class, 'markAsRead']);

        Route::post('payment/initiate',      [PaymentInitiationController::class, 'initiate']);

        Route::get('publications',           [MemberPublicationController::class, 'index']);
        Route::post('publications',          [MemberPublicationController::class, 'store']);
        Route::delete('publications/{id}',   [MemberPublicationController::class, 'destroy']);

        // Members – full info (with email/phone)
        Route::get('members',                [MemberController::class, 'indexAuthenticated']);
        Route::get('members/{id}',           [MemberController::class, 'showAuthenticated']);
        Route::get('membership/upgrade-check', [MembershipUpgradeController::class, 'checkUpgradeEligibility']);
        Route::post('membership/upgrade', [MembershipUpgradeController::class, 'initiateUpgrade']);
        Route::post('membership/upgrade-cancel', [MembershipUpgradeController::class, 'cancelPendingUpgrade']);
    });

    // Payment callbacks (no auth required)
    Route::match(['get', 'post'], 'payment/success', [PaymentCallbackController::class, 'success']);
    Route::match(['get', 'post'], 'payment/fail',    [PaymentCallbackController::class, 'fail']);
    Route::match(['get', 'post'], 'payment/cancel',  [PaymentCallbackController::class, 'cancel']);
    Route::post('payment/ipn', [PaymentCallbackController::class, 'ipn']);
});

Route::post('/member/auth/forgot-password', [MemberAuthController::class, 'forgotPassword']);
Route::post('/member/auth/verify-reset-token', [MemberAuthController::class, 'verifyResetToken']);
Route::post('/member/auth/reset-password', [MemberAuthController::class, 'resetPassword']);

// ══════════════════════════════════════════════════════════════════════════
//  PUBLIC ROUTES  —  No middleware, no token required
//  Consumed by React frontend (Home, About, Projects, Services, etc.)
// ══════════════════════════════════════════════════════════════════════════
Route::prefix('public')->group(function () {
    // Static content
    Route::get('slider',          [SliderController::class, 'index']);
    Route::get('slider/{slider}', [SliderController::class, 'show']);

    Route::get('clients',          [ClientController::class, 'index']);
    Route::get('clients/{client}', [ClientController::class, 'show']);

    Route::get('news',        [NewsController::class, 'index']);
    Route::get('news/{slug}', [NewsController::class, 'showBySlug']);

    Route::get('events',      [EventController::class, 'index']);
    Route::get('events/{id}', [EventController::class, 'show']);

    Route::get('messages',      [MessageController::class, 'index']);
    Route::get('messages/{id}', [MessageController::class, 'show']);

    Route::get('team',      [TeamController::class, 'publicIndex']);
    Route::get('team/{id}', [TeamController::class, 'publicShow']);

    // Gallery (Albums)
    Route::get('albums',      [AlbumController::class, 'index']);
    Route::get('albums/{id}', [AlbumController::class, 'show']);

    // Album Types
    Route::get('album-types',      [AlbumTypeController::class, 'index']);
    Route::get('album-types/{id}', [AlbumTypeController::class, 'show']);

    // Videos
    Route::get('videos',      [VideoController::class, 'index']);
    Route::get('videos/{id}', [VideoController::class, 'show']);

    // Activities
    Route::get('activities',      [ActivityController::class, 'index']);
    Route::get('activities/{id}', [ActivityController::class, 'show']);

    // Newsletters
    Route::get('newsletters',      [NewsletterController::class, 'index']);
    Route::get('newsletters/{id}', [NewsletterController::class, 'show']);

    // Members (public view – limited fields)
    Route::get('members',      [MemberController::class, 'indexPublic']);
    Route::get('members/{id}', [MemberController::class, 'showPublic']);

    // ── Committee (public) ────────────────────────────────────────────────
    // NOTE: 'active' must be registered BEFORE '{id}' to avoid being treated
    //       as an ID parameter.
    Route::get('committee-sessions/active',              [CommitteeSessionController::class, 'publicActive']);
    Route::get('committee-sessions',                     [CommitteeSessionController::class, 'publicIndex']);
    Route::get('committee-sessions/{id}',                [CommitteeSessionController::class, 'publicShow']);
    Route::get('committee-sessions/{sessionId}/members', [CommitteeMemberController::class, 'publicIndex']);
    Route::get('committee-members/{id}',                 [CommitteeMemberController::class, 'publicShow']);
});

// ── Contact form submission (public, no auth) ─────────────────────────────
Route::post('contact', [ContactController::class, 'submit']);

// ── Public Donation Routes ──────────────────────────────────────────────────
Route::prefix('donation')->group(function () {
    Route::post('initiate',                              [DonationController::class, 'initiate']);
    Route::match(['get', 'post'], 'success',             [DonationController::class, 'success']);
    Route::match(['get', 'post'], 'fail',                [DonationController::class, 'fail']);
    Route::match(['get', 'post'], 'cancel',              [DonationController::class, 'cancel']);
    Route::post('ipn',                                   [DonationController::class, 'ipn']);
});

// ══════════════════════════════════════════════════════════════════════════
//  PROTECTED ROUTES  —  Requires auth:sanctum token
// ══════════════════════════════════════════════════════════════════════════
Route::middleware('auth:sanctum')->group(function () {

    // ── Admin Auth ──────────────────────────────────────────────────────────
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('auth/me',      [AuthController::class, 'me']);

    // ── User management ────────────────────────────────────────────────────
    Route::apiResource('users', UserController::class);
    Route::post('users/{user}/assign-role',    [UserController::class, 'assignRole']);
    Route::patch('users/{user}/toggle-status', [UserController::class, 'toggleStatus']);

    // ── Role & Permission management ──────────────────────────────────────
    Route::apiResource('roles', RoleController::class);
    Route::post('roles/{role}/assign-permissions', [RoleController::class, 'assignPermissions']);
    Route::apiResource('permissions', PermissionController::class);

    // ── Landing Page ──────────────────────────────────────────────────────
    Route::apiResource('slider', SliderController::class);
    Route::apiResource('client', ClientController::class);

    // ── Announcements ─────────────────────────────────────────────────────
    Route::apiResource('news', NewsController::class);
    Route::apiResource('blog', NewsController::class);

    // ── Events ────────────────────────────────────────────────────────────
    // Literal path MUST be registered before apiResource()'s events/{event}
    // wildcard, or Laravel matches events/{event} first and calls show()
    // with event="members-for-selection" (404 via findOrFail). Route
    // matching happens in file-registration order — `route:list`'s display
    // order (often alphabetical-by-URI) is NOT the same thing and can look
    // "already fixed" even when the file itself isn't.
    Route::get('events/members-for-selection', [EventController::class, 'membersForSelection']);
    Route::apiResource('events', EventController::class)->except(['update']);
    Route::post('events/{id}/update', [EventController::class, 'update']);

    // ── Event email distribution ────────────────────────────────────────
    Route::post('events/{id}/send',        [EventController::class, 'send']);
    Route::get('events/{id}/send-history', [EventController::class, 'sendHistory']);
    Route::post('event-email-logs/{logId}/retry', [EventController::class, 'retryFailedLog']);

    // ── Messages ──────────────────────────────────────────────────────────
    Route::apiResource('messages', MessageController::class);

    // ── Contact messages (admin management) ──────────────────────────────
    Route::get('contact',         [ContactController::class, 'index']);
    Route::get('contact/{id}',    [ContactController::class, 'show']);
    Route::put('contact/{id}',    [ContactController::class, 'update']);
    Route::delete('contact/{id}', [ContactController::class, 'destroy']);

    // ── Team ──────────────────────────────────────────────────────────────
    Route::apiResource('team', TeamController::class);

    // ── Videos (admin) ────────────────────────────────────────────────────
    Route::get('videos',              [VideoController::class, 'index']);
    Route::post('videos',             [VideoController::class, 'store']);
    Route::get('videos/{id}',         [VideoController::class, 'show']);
    Route::post('videos/{id}/update', [VideoController::class, 'update']);
    Route::delete('videos/{id}',      [VideoController::class, 'destroy']);

    // ── Gallery / Album Management ────────────────────────────────────────
    Route::get('albums',                    [AlbumController::class, 'index']);
    Route::post('albums',                   [AlbumController::class, 'store']);
    Route::get('albums/{id}',               [AlbumController::class, 'show']);
    Route::post('albums/{id}/update',       [AlbumController::class, 'update']);
    Route::delete('albums/{id}',            [AlbumController::class, 'destroy']);
    Route::post('albums/{id}/images',       [AlbumController::class, 'addImages']);
    Route::delete('album-images/{imageId}', [AlbumController::class, 'destroyImage']);

    // Album Types
    Route::post('album-types',        [AlbumTypeController::class, 'store']);
    Route::get('album-types',         [AlbumTypeController::class, 'index']);
    Route::get('album-types/{id}',    [AlbumTypeController::class, 'show']);
    Route::put('album-types/{id}',    [AlbumTypeController::class, 'update']);
    Route::delete('album-types/{id}', [AlbumTypeController::class, 'destroy']);

    // ── Profile (admin users) ────────────────────────────────────────────
    Route::put('profile',          [ProfileController::class, 'update']);
    Route::put('profile/password', [ProfileController::class, 'changePassword']);

    // ── Donation history (authenticated members) ──────────────────────────
    Route::prefix('donation')->group(function () {
        Route::get('history', [DonationController::class, 'history']);
    });

    // ── Committee Sessions (admin) ────────────────────────────────────────
    // NOTE: 'active' literal route is public-only; admin always gets full
    //       session data via index/show. No conflict here since the public
    //       routes are outside this middleware group.
    Route::get('committee-sessions',                     [CommitteeSessionController::class, 'index']);
    Route::post('committee-sessions',                    [CommitteeSessionController::class, 'store']);
    Route::get('committee-sessions/{id}',                [CommitteeSessionController::class, 'show']);
    Route::put('committee-sessions/{id}',                [CommitteeSessionController::class, 'update']);
    Route::delete('committee-sessions/{id}',             [CommitteeSessionController::class, 'destroy']);
    Route::patch('committee-sessions/{id}/status',       [CommitteeSessionController::class, 'overrideStatus']);

    // ── Committee Members (admin) ─────────────────────────────────────────
    Route::get('committee-sessions/{sessionId}/members',  [CommitteeMemberController::class, 'index']);
    Route::post('committee-sessions/{sessionId}/members', [CommitteeMemberController::class, 'store']);
    Route::get('committee-members/{id}',                  [CommitteeMemberController::class, 'show']);
    Route::post('committee-members/{id}/update',          [CommitteeMemberController::class, 'update']);
    Route::delete('committee-members/{id}',               [CommitteeMemberController::class, 'destroy']);
    Route::patch('committee-members/{id}/toggle-publish', [CommitteeMemberController::class, 'togglePublish']);

    // ── Admin sub-group ───────────────────────────────────────────────────
    Route::prefix('admin')->group(function () {

        // ─── Member Management ────────────────────────────────────────────
        Route::get('members/stats',                        [AdminMemberController::class, 'stats']);
        Route::get('members/publications',                 [AdminMemberController::class, 'publications']);
        Route::delete('members/publications/{id}',         [AdminMemberController::class, 'deletePublication']);
        Route::get('members/export',                       [AdminMemberController::class, 'exportPdf']);
        Route::get('members/export-excel',                 [AdminMemberController::class, 'exportExcel']);

        Route::get('members',                              [AdminMemberController::class, 'index']);
        Route::get('members/{id}',                         [AdminMemberController::class, 'show']);
        Route::post('members',                             [AdminMemberController::class, 'store']);
        Route::put('members/{id}',                         [AdminMemberController::class, 'update']);
        Route::delete('members/{id}',                      [AdminMemberController::class, 'destroy']);

        Route::post('members/{id}/approve',                [AdminMemberController::class, 'approve']);
        Route::post('members/{id}/block',                  [AdminMemberController::class, 'block']);
        Route::post('members/{id}/unblock',                [AdminMemberController::class, 'unblock']);

        Route::get('members/{id}/publications',            [AdminMemberController::class, 'memberPublications']);

        // ─── Payment Management ──────────────────────────────────────────
        Route::get('payments/stats',                       [AdminPaymentController::class, 'stats']);
        Route::get('payments/export',                      [AdminPaymentController::class, 'export']);
        Route::get('payments/export-pdf',                  [AdminPaymentController::class, 'exportPdf']);
        Route::get('payments',                             [AdminPaymentController::class, 'index']);
        Route::get('payments/{id}',                        [AdminPaymentController::class, 'show']);
        Route::put('payments/{id}/status',                 [AdminPaymentController::class, 'updateStatus']);
        Route::get('payments/{id}/invoice',                [AdminPaymentController::class, 'invoicePdf']);

        // ─── Donation Management ─────────────────────────────────────────
        Route::get('donations/stats',                      [AdminDonationController::class, 'stats']);
        Route::get('donations',                            [AdminDonationController::class, 'index']);
        Route::get('donations/{id}',                       [AdminDonationController::class, 'show']);
        Route::put('donations/{id}/status',                [AdminDonationController::class, 'updateStatus']);
        Route::delete('donations/{id}',                    [AdminDonationController::class, 'destroy']);
        Route::get('donations/export',                     [AdminDonationController::class, 'export']);

        // ─── Offline Payments ────────────────────────────────────────────
        Route::get('offline-payments/stats',               [AdminOfflinePaymentController::class, 'stats']);
        Route::get('offline-payments',                     [AdminOfflinePaymentController::class, 'index']);
        Route::get('offline-payments/member/{id}',         [AdminOfflinePaymentController::class, 'getMemberDetails']);
        Route::post('offline-payments',                    [AdminOfflinePaymentController::class, 'store']);
        Route::put('offline-payments/{id}',                [AdminOfflinePaymentController::class, 'update']);
        Route::delete('offline-payments/{id}',             [AdminOfflinePaymentController::class, 'destroy']);

        // ─── SSL Transactions ────────────────────────────────────────────
        Route::get('ssl/transactions/stats',               [SslTransactionController::class, 'stats']);
        Route::get('ssl/transactions',                     [SslTransactionController::class, 'index']);
        Route::get('ssl/transactions/{id}',                [SslTransactionController::class, 'show']);

        // ─── Notifications (admin) ───────────────────────────────────────
        Route::get('notifications',                        [NotificationController::class, 'adminIndex']);
        Route::get('notifications/unread-count',            [NotificationController::class, 'unreadCount']);
        Route::post('notifications/read-all',               [NotificationController::class, 'markAllRead']);
        Route::post('notifications/{id}/read',              [NotificationController::class, 'markAsRead']);
    });
});


    // ── Activities ────────────────────────────────────────────────────────
    Route::get('activities',              [ActivityController::class, 'index']);
    Route::get('activities/{id}',         [ActivityController::class, 'show']);
    Route::post('activities',             [ActivityController::class, 'store']);
    Route::post('activities/{id}/update', [ActivityController::class, 'update']);
    Route::delete('activities/{id}',      [ActivityController::class, 'destroy']);

    
    // ── Newsletters ──────────────────────────────────────────────────────
    Route::middleware('auth:sanctum')->group(function () {

        Route::get('newsletters',              [NewsletterController::class, 'index']);
        Route::post('newsletters',             [NewsletterController::class, 'store']);

        // ── Newsletter email distribution ─────────────────────────────────
        Route::get('newsletters/members-for-selection', [NewsletterController::class, 'membersForSelection']);

        Route::get('newsletters/{id}',         [NewsletterController::class, 'show']);
        Route::post('newsletters/{id}/update', [NewsletterController::class, 'update']);
        Route::delete('newsletters/{id}',      [NewsletterController::class, 'destroy']);

        Route::post('newsletters/{id}/send',         [NewsletterController::class, 'send']);
        Route::get('newsletters/{id}/send-history',  [NewsletterController::class, 'sendHistory']);
        Route::post('newsletter-email-logs/{logId}/retry', [NewsletterController::class, 'retryFailedLog']);
    });