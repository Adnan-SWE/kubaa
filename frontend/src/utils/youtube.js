/**
 * youtube.js  —  src/utils/youtube.js
 *
 * Small shared helper for the Activity-as-Podcast feature. Mirrors the
 * PHP App\Support\YouTubeHelper class so front and back agree on what
 * counts as a valid link. Used by:
 *   - src/front/PodcastPlayerModal.jsx  (embed player)
 *   - src/front/ActivitiesSection.jsx   (homepage podcast cards)
 *   - src/front/ActivitiesPage.jsx      (podcast listing page)
 *   - src/pages/activities/Activities.jsx (admin thumbnail preview)
 *
 * Supports:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   https://www.youtube.com/shorts/VIDEO_ID
 */

const YOUTUBE_ID_PATTERN =
  /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;

/** Extract the 11-character video ID, or null if the URL doesn't match. */
export function extractYouTubeId(url) {
  if (!url) return null;
  const match = String(url).match(YOUTUBE_ID_PATTERN);
  return match ? match[1] : null;
}

/** Build the embeddable player URL for the modal iframe. */
export function toEmbedUrl(url) {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
}

/** YouTube's own hosted thumbnail — used only as a last-resort fallback. */
export function fallbackThumbnail(url) {
  const id = extractYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

/** True if the string is a recognizable YouTube URL. */
export function isValidYouTubeUrl(url) {
  return extractYouTubeId(url) !== null;
}
