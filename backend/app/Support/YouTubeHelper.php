<?php

namespace App\Support;

/**
 * YouTubeHelper — small shared utility for the Activity-as-Podcast feature.
 *
 * Extracted so both ActivityController (validation-adjacent logic) and
 * ActivityResource (response shaping) can reuse the same URL parsing
 * instead of duplicating regex. Mirrors the parsing approach referenced
 * in the Videos module, but lives independently — the Activity module
 * does not call into Videos at all.
 *
 * Supports:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   https://www.youtube.com/shorts/VIDEO_ID
 */
class YouTubeHelper
{
    /**
     * Extract the 11-character YouTube video ID from any supported URL shape.
     * Returns null if the URL doesn't match a known YouTube pattern.
     */
    public static function extractId(?string $url): ?string
    {
        if (!$url) {
            return null;
        }

        $pattern = '/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i';

        if (preg_match($pattern, $url, $matches)) {
            return $matches[1];
        }

        return null;
    }

    /**
     * Build the embeddable player URL for the modal iframe.
     * Returns null if the ID can't be determined.
     */
    public static function toEmbedUrl(?string $url): ?string
    {
        $id = self::extractId($url);

        return $id ? "https://www.youtube.com/embed/{$id}" : null;
    }

    /**
     * Build YouTube's own hosted thumbnail URL, used as a fallback when
     * no custom thumbnail has been uploaded for the podcast entry.
     */
    public static function fallbackThumbnail(?string $url): ?string
    {
        $id = self::extractId($url);

        return $id ? "https://img.youtube.com/vi/{$id}/hqdefault.jpg" : null;
    }

    /**
     * True if the given string is a URL matching one of the supported
     * YouTube formats. Used by the request validation rule.
     */
    public static function isValidYouTubeUrl(?string $url): bool
    {
        return self::extractId($url) !== null;
    }
}
