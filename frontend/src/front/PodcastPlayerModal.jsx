/**
 * PodcastPlayerModal.jsx  —  src/front/PodcastPlayerModal.jsx
 *
 * Shared embedded-YouTube modal used by both the homepage KUBAA Podcast
 * section (ActivitiesSection.jsx) and the public podcast listing page
 * (ActivitiesPage.jsx), so the embed/modal logic lives in exactly one
 * place instead of being duplicated across both.
 *
 * Props:
 *   item     — the activity/podcast object from ActivityResource
 *              (needs: embed_url, title, sub_title)
 *   onClose  — called when the modal should close
 *
 * Close behavior: the modal only closes via the "X" button in the header.
 * Clicking the backdrop/overlay does NOT close it, and the Escape key
 * does NOT close it either — this is intentional, not an oversight.
 */

import { useEffect } from "react";

export default function PodcastPlayerModal({ item, onClose }) {
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!item) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(8,14,20,0.82)",
        backdropFilter: "blur(4px)",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "clamp(16px, 4vw, 40px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 880,
          background: "#0f1e2e",
          borderRadius: 16,
          overflow: "hidden",
          boxShadow: "0 24px 64px rgba(0,0,0,0.4)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ minWidth: 0, paddingRight: 12 }}>
            <h3
              style={{
                margin: 0,
                fontSize: "clamp(14px,1.6vw,16px)",
                fontWeight: 700,
                color: "#fff",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {item.title}
            </h3>
            {item.sub_title && (
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: 12.5,
                  color: "rgba(255,255,255,0.6)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {item.sub_title}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              flexShrink: 0,
              width: 32,
              height: 32,
              borderRadius: "50%",
              border: "none",
              background: "rgba(255,255,255,0.08)",
              color: "#fff",
              fontSize: 16,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", background: "#000" }}>
          {item.embed_url ? (
            <iframe
              src={item.embed_url}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(255,255,255,0.6)",
                fontSize: 14,
              }}
            >
              This podcast doesn't have a valid YouTube link yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}