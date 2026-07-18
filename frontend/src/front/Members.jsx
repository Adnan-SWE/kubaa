/**
 * Members.jsx — KUBAA Members Directory
 * Updated: roll number (student_id) visible to all, searchable, shown in card + table
 */

import { useState, useEffect, useRef, useCallback, useMemo, memo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/* ─────────────────────────────────────────────────────────────────────────
   CONFIG
   ───────────────────────────────────────────────────────────────────────── */
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";
const PER_PAGE = 9;

/* ─────────────────────────────────────────────────────────────────────────
   DESIGN TOKENS
   ───────────────────────────────────────────────────────────────────────── */
const T = {
  bg:           "#f6f9f7",
  bgDeep:       "#ffffff",
  surfaceHigh:  "#eef4f0",
  border:       "rgba(15,42,30,0.08)",
  borderMid:    "rgba(15,42,30,0.14)",
  accent:       "#b45f06",
  accentDim:    "#8e4a05",
  accentGlow:   "rgba(180,95,6,0.18)",
  accentSubtle: "rgba(180,95,6,0.08)",
  green:        "#1f8a4c",
  greenSubtle:  "rgba(31,138,76,0.09)",
  blue:         "#1d6fa5",
  blueSubtle:   "rgba(29,111,165,0.09)",
  red:          "#b3261e",
  redSubtle:    "rgba(179,38,30,0.08)",
  textPrimary:  "#0f1f17",
  textSec:      "#475a52",
  textMuted:    "#7a8a82",
  fontDisplay:  "'Ubuntu Sans', sans-serif",
  radius:       "14px",
  radiusSm:     "10px",
  radiusLg:     "20px",
};

/* ─────────────────────────────────────────────────────────────────────────
   HOOKS
   ───────────────────────────────────────────────────────────────────────── */
function useDebounce(value, delay = 320) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) el.classList.add("visible"); },
      { threshold: 0.06 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

function useOutsideClick(ref, callback) {
  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) callback();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [ref, callback]);
}

function useLockBodyScroll(locked) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [locked]);
}

function useEscapeKey(active, onEscape) {
  useEffect(() => {
    if (!active) return;
    const handler = (e) => { if (e.key === "Escape") onEscape(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [active, onEscape]);
}

/* ─────────────────────────────────────────────────────────────────────────
   HELPERS
   ───────────────────────────────────────────────────────────────────────── */
function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_PALETTE = [
  { bg: "#fdf0e3", fg: "#b45f06" },
  { bg: "#e8f5ee", fg: "#1f8a4c" },
  { bg: "#e7f1fb", fg: "#1d6fa5" },
  { bg: "#f4ecf9", fg: "#7c3aed" },
  { bg: "#fdeceb", fg: "#b3261e" },
  { bg: "#eef4f0", fg: "#475a52" },
];
function avatarPalette(name) {
  return AVATAR_PALETTE[hashStr(name || "?") % AVATAR_PALETTE.length];
}

function membershipMeta(status, memberType = null) {
  // ✅ Use member_type for accurate display
  if (memberType !== null && memberType !== undefined) {
    if (memberType === 100) {
      return { cls: "lifetime", label: "Lifetime Member" };
    }
    // member_type 99, 0, or anything else → General Member
    return { cls: "yearly", label: "General Member" };
  }
  
  // Fallback for backward compatibility
  const s = (status ?? "").toLowerCase();
  if (s.includes("lifetime")) return { cls: "lifetime", label: "Lifetime Member" };
  return { cls: "yearly", label: "General Member" };
}

function uniqueSortedStrings(arr) {
  return [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
function uniqueSortedYears(arr) {
  return [...new Set(arr.filter(Boolean))].sort((a, b) => b - a);
}
/** Batch dropdown range: 1995 → current year, ascending. */
function generateBatchRange(startYear = 1995) {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let y = startYear; y <= currentYear; y++) years.push(y);
  return years;
}

function getAuthHeaders() {
  const token = localStorage.getItem("member_token") || localStorage.getItem("auth_token");
  if (!token) return { Accept: "application/json" };
  return { Accept: "application/json", Authorization: `Bearer ${token}` };
}

function normalizeMember(raw, idx) {
  return {
    id:               raw.id ?? raw.member_id ?? idx,
    student_id:       raw.student_id ?? raw.member_studentid ?? null,
    name:             raw.name ?? raw.full_name ?? "Unnamed Member",
    photo:            raw.photo_url ?? raw.image_url ?? raw.photo ?? null,
    batch:            Number(raw.batch ?? raw.batch_year ?? raw.year ?? 0) || null,
    degree:           raw.degree ?? raw.program ?? "BSC",
    designation:      raw.designation ?? raw.profession ?? raw.title ?? "Alumni Member",
    organization:     raw.organization ?? raw.company ?? raw.employer ?? "",
    location:         raw.location ?? raw.city ?? raw.address ?? "Bangladesh",
    membershipStatus: raw.membership_status ?? raw.membership ?? raw.status ?? "General Member",
    // ✅ Store member_type for accurate badge display
    member_type:      raw.member_type ?? raw.membership_type_code ?? null,
    // ✅ Store membership status code for reference
    membership_status_code: raw.membership_status_code ?? raw.member_membershipstatus ?? null,
    email:            raw.email ?? null,
    phone:            raw.phone ?? raw.mobile ?? null,
    gender:           raw.gender ?? null,
    dob:              raw.dob ?? null,
    blood_group:      raw.blood_group ?? null,
    detail:           raw.detail ?? null,
    // ✅ Only present when returned by a Nearby (coordinate-based) search
    distance_km:      raw.distance_km ?? null,
  };
}

/* ─────────────────────────────────────────────────────────────────────────
   SAMPLE DATA
   ───────────────────────────────────────────────────────────────────────── */
const SAMPLE_MEMBERS_RAW = [
  { name: "Md. Tanvir Hasan",        batch: 2009, roll: "090401",  degree: "BSc", designation: "Senior Software Engineer",         organization: "Therap (BD) Ltd.",                       location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Farzana Yasmin",          batch: 2012, roll: "120402",  degree: "MSc", designation: "Research Scientist",               organization: "icddr,b",                                location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Shakil Ahmed Khan",       batch: 2006, roll: "060403",  degree: "BSc", designation: "Assistant Professor",              organization: "Khulna University",                      location: "Khulna",     membership: "Lifetime Membership" },
  { name: "Nusrat Jahan Mridha",     batch: 2015, roll: "150404",  degree: "MSc", designation: "Bioinformatics Analyst",           organization: "Novogene Singapore",                     location: "Singapore",  membership: "Yearly Membership" },
  { name: "Rezaul Karim Bhuiyan",    batch: 1998, roll: "980405",  degree: "BSc", designation: "Deputy General Manager",           organization: "Square Pharmaceuticals",                 location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Tasnim Sultana Era",      batch: 2018, roll: "180406",  degree: "BSc", designation: "PhD Researcher",                  organization: "University of Tokyo",                    location: "Tokyo",      membership: "Yearly Membership" },
  { name: "Imran Hossain Rocky",     batch: 2003, roll: "030407",  degree: "BSc", designation: "QA Manager",                      organization: "Beximco Pharmaceuticals",                location: "Dhaka",      membership: "Membership Expired" },
  { name: "Sumaiya Akter Suchi",     batch: 2020, roll: "200408",  degree: "BSc", designation: "Microbiologist",                  organization: "National Institute of Biotechnology",    location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Asif Mahmud Pranto",      batch: 2011, roll: "110409",  degree: "MSc", designation: "Data Scientist",                  organization: "Grameenphone",                           location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Kazi Rumana Afrin",       batch: 2008, roll: "080410",  degree: "BSc", designation: "Lecturer",                        organization: "Jashore University of Science & Technology", location: "Jashore", membership: "Lifetime Membership" },
  { name: "Tahmidul Islam Shawon",   batch: 2014, roll: "140411",  degree: "BSc", designation: "Project Manager",                 organization: "BRAC",                                   location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Jannatul Ferdous Mim",    batch: 2016, roll: "160412",  degree: "BSc", designation: "Clinical Research Associate",     organization: "IEDCR",                                  location: "Dhaka",      membership: "Membership Expired" },
  { name: "Saiful Islam Sarkar",     batch: 2002, roll: "020413",  degree: "BSc", designation: "Founder & CEO",                   organization: "BioGen Solutions Ltd.",                  location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Mahmuda Khanam Joty",     batch: 2019, roll: "190414",  degree: "BSc", designation: "Quality Control Officer",         organization: "Incepta Pharmaceuticals",                location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Rashedul Alam Niloy",     batch: 2005, roll: "050415",  degree: "BSc", designation: "Government Officer (BCS)",        organization: "Ministry of Health",                     location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Sadia Islam Trisha",      batch: 2021, roll: "210416",  degree: "BSc", designation: "Genetic Counselor",               organization: "Evercare Hospital",                      location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Golam Rabbani Sajib",     batch: 2000, roll: "000417",  degree: "BSc", designation: "Bank Officer",                    organization: "Bangladesh Bank",                        location: "Dhaka",      membership: "Membership Expired" },
  { name: "Afsana Mimi",             batch: 2017, roll: "170418",  degree: "BSc", designation: "Field Epidemiologist",            organization: "World Health Organization",              location: "Dubai",      membership: "Yearly Membership" },
  { name: "Tariqul Islam Tushar",    batch: 2010, roll: "100419",  degree: "MSc", designation: "Product Manager",                 organization: "bKash Limited",                          location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Farhana Akter Liza",      batch: 2013, roll: "130420",  degree: "MSc", designation: "Postdoctoral Fellow",             organization: "Harvard T.H. Chan School",               location: "Boston",     membership: "Yearly Membership" },
  { name: "Shamsul Arefin Khan",     batch: 1996, roll: "960421",  degree: "BSc", designation: "Scientific Officer",              organization: "Renata Limited",                         location: "Dhaka",      membership: "Lifetime Membership" },
  { name: "Nazia Sultana Tonni",     batch: 2022, roll: "220422",  degree: "BSc", designation: "Business Analyst",                organization: "Robi Axiata Limited",                    location: "Dhaka",      membership: "Yearly Membership" },
  { name: "Anisur Rahman Apurbo",    batch: 2004, roll: "040423",  degree: "BSc", designation: "Marketing Executive",             organization: "ACI Limited",                            location: "Chattogram", membership: "Membership Expired" },
  { name: "Ruksana Parvin Tania",    batch: 2007, roll: "070424",  degree: "MSc", designation: "Entrepreneur",                    organization: "Self-employed",                          location: "Sydney",     membership: "Lifetime Membership" },
];

const SAMPLE_MEMBERS = SAMPLE_MEMBERS_RAW.map((m, i) =>
  normalizeMember({
    id: i + 1,
    student_id: m.roll,
    name: m.name,
    batch: m.batch,
    degree: m.degree,
    designation: m.designation,
    organization: m.organization,
    location: m.location,
    membership_status: m.membership,
    email: null,
    phone: null,
  }, i)
);

/* ─────────────────────────────────────────────────────────────────────────
   DATA HOOK
   ───────────────────────────────────────────────────────────────────────── */
function useMembersData() {
  const [members, setMembers] = useState(SAMPLE_MEMBERS);
  const [loading, setLoading]   = useState(true);
  const [isLive, setIsLive]     = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/public/members?per_page=999`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const list = json?.data?.data ?? json?.data ?? [];
        if (active && Array.isArray(list) && list.length > 0) {
          setMembers(list.map(normalizeMember));
          setIsLive(true);
        }
      } catch { /* keep sample */ }
      finally  { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  return { members, loading, isLive };
}

/* ─────────────────────────────────────────────────────────────────────────
   NEARBY MEMBERS (coordinate-based) — additive filter, opt-in only.
   Browser geolocation is only requested when the user explicitly clicks
   "Use My Current Location". Once coordinates + a radius are chosen, we
   hit the existing public members endpoint with extra optional query
   params (latitude/longitude/radius); the backend ignores them entirely
   when absent, so normal directory browsing is untouched.
   ───────────────────────────────────────────────────────────────────────── */
const RADIUS_OPTIONS_KM = [5, 10, 20, 50, 100];

function useNearbyMembers() {
  const [nearby, setNearby] = useState({
    active: false,          // is a nearby result set currently applied?
    status: "idle",         // idle | locating | denied | unavailable | timeout | unsupported | ready
    coords: null,           // { lat, lng }
    radius: 20,
    members: [],            // members returned by backend, closest-first
    loading: false,
    error: null,
  });

  const requestLocation = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setNearby(n => ({ ...n, status: "unsupported" }));
      return;
    }
    setNearby(n => ({ ...n, status: "locating", error: null }));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNearby(n => ({
          ...n,
          status: "ready",
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        }));
      },
      (err) => {
        const status = err.code === err.PERMISSION_DENIED ? "denied"
          : err.code === err.TIMEOUT ? "timeout"
          : "unavailable";
        setNearby(n => ({ ...n, status }));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  }, []);

  const setRadius = useCallback((radius) => {
    setNearby(n => ({ ...n, radius }));
  }, []);

  const runSearch = useCallback(async (coordsArg, radiusArg) => {
    const coords = coordsArg;
    const radius = radiusArg;
    if (!coords) return;
    setNearby(n => ({ ...n, loading: true, error: null }));
    try {
      const params = new URLSearchParams({
        per_page: "999",
        latitude: String(coords.lat),
        longitude: String(coords.lng),
        radius: String(radius),
      });
      const res = await fetch(`${API_BASE}/public/members?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const list = json?.data?.data ?? json?.data ?? [];
      setNearby(n => ({
        ...n,
        active: true,
        loading: false,
        members: Array.isArray(list) ? list.map(normalizeMember) : [],
      }));
    } catch {
      setNearby(n => ({ ...n, loading: false, error: "Couldn't load nearby members. Please try again." }));
    }
  }, []);

  const clear = useCallback(() => {
    setNearby({ active: false, status: "idle", coords: null, radius: 20, members: [], loading: false, error: null });
  }, []);

  return { nearby, requestLocation, setRadius, runSearch, clear };
}

const NEARBY_STATUS_MESSAGES = {
  locating:    "Detecting your location…",
  denied:      "Location permission denied. Enable location access in your browser settings to use this feature.",
  unavailable: "We couldn't determine your location right now. Please try again.",
  timeout:     "Location request timed out. Please try again.",
  unsupported: "Your browser doesn't support geolocation.",
  ready:       "Location detected — pick a radius and search.",
};
const NEARBY_ERROR_STATUSES = new Set(["denied", "unavailable", "timeout", "unsupported"]);

async function fetchMemberDetail(id, signal) {
  const res = await fetch(`${API_BASE}/member/members/${id}`, { headers: getAuthHeaders(), signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return normalizeMember(json?.data ?? {});
}

/* ─────────────────────────────────────────────────────────────────────────
   ICONS
   ───────────────────────────────────────────────────────────────────────── */
const Icon = {
  search: <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.4"/><path d="M9.5 9.5L13 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>,
  filter: <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M1 3h13M3 7.5h9M5.5 12h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>,
  grid:   <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="7.5" y="1" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="1" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/><rect x="7.5" y="7.5" width="5.5" height="5.5" rx="1.2" fill="currentColor" opacity="0.8"/></svg>,
  rows:   <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/><rect x="1" y="5.5" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/><rect x="1" y="10" width="12" height="2.5" rx="0.8" fill="currentColor" opacity="0.8"/></svg>,
  cap:    <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 1.5L1 4l5.5 2.5L12 4 6.5 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/><path d="M3.5 5.5v3c0 1 1.34 1.8 3 1.8s3-.8 3-1.8v-3" stroke="currentColor" strokeWidth="1.3"/></svg>,
  id:     <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="2.5" width="11" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.3"/><path d="M4 6h2M4 8h5M8 6h1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>,
  pin:    <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M6.5 12s4.5-4.2 4.5-7.3a4.5 4.5 0 10-9 0C2 7.8 6.5 12 6.5 12z" stroke="currentColor" strokeWidth="1.3"/><circle cx="6.5" cy="4.8" r="1.6" stroke="currentColor" strokeWidth="1.3"/></svg>,
  users:  <svg width="17" height="17" viewBox="0 0 20 20" fill="none"><circle cx="7" cy="6.5" r="2.7" stroke={T.accent} strokeWidth="1.5"/><circle cx="14" cy="7.2" r="2.1" stroke={T.accent} strokeWidth="1.5"/><path d="M2 16c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke={T.accent} strokeWidth="1.5" strokeLinecap="round"/><path d="M12.5 11.3c2.2.2 3.8 2.1 3.8 4.4" stroke={T.accent} strokeWidth="1.5" strokeLinecap="round"/></svg>,
  layers: <svg width="17" height="17" viewBox="0 0 20 20" fill="none"><path d="M10 2.5L2.5 7 10 11.5 17.5 7 10 2.5z" stroke={T.green} strokeWidth="1.5" strokeLinejoin="round"/><path d="M2.5 11l7.5 4.5L17.5 11" stroke={T.green} strokeWidth="1.5" strokeLinejoin="round"/><path d="M2.5 14.5L10 19l7.5-4.5" stroke={T.green} strokeWidth="1.5" strokeLinejoin="round"/></svg>,
  globe:  <svg width="17" height="17" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="7.5" stroke={T.blue} strokeWidth="1.5"/><path d="M2.5 10h15M10 2.5c2 2 3 5 3 7.5s-1 5.5-3 7.5c-2-2-3-5-3-7.5s1-5.5 3-7.5z" stroke={T.blue} strokeWidth="1.5"/></svg>,
  badge:  <svg width="17" height="17" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="8" r="4.5" stroke="#7c3aed" strokeWidth="1.5"/><path d="M7 11.5L6 18l4-2 4 2-1-6.5" stroke="#7c3aed" strokeWidth="1.5" strokeLinejoin="round"/></svg>,
  mail:   <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><rect x="1" y="2.5" width="12" height="9" rx="1.4" stroke="currentColor" strokeWidth="1.3"/><path d="M1.5 3.3l5.5 4.2 5.5-4.2" stroke="currentColor" strokeWidth="1.3"/></svg>,
  lock:   <svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="7" y="16" width="22" height="15" rx="3" stroke={T.accent} strokeWidth="2"/><path d="M12 16v-5a6 6 0 0112 0v5" stroke={T.accent} strokeWidth="2" strokeLinecap="round"/><circle cx="18" cy="23" r="2.5" fill={T.accent}/><path d="M18 25.5v3" stroke={T.accent} strokeWidth="2" strokeLinecap="round"/></svg>,
  phone:  <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M3.5 1.5h3l1.2 3-1.8 1.1a7.5 7.5 0 003.5 3.5L10.5 7.3l3 1.2v3a1 1 0 01-1 1C5.3 12.5 1.5 8.7 1.5 4.5a1 1 0 011-1h1z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/></svg>,
  briefcase: <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><rect x="1" y="4" width="11" height="7.5" rx="1.2" stroke="currentColor" strokeWidth="1.3"/><path d="M4.3 4V2.8a1 1 0 011-1h2.4a1 1 0 011 1V4" stroke="currentColor" strokeWidth="1.3"/><path d="M1 7.3h11" stroke="currentColor" strokeWidth="1.2"/></svg>,
};

/* ─────────────────────────────────────────────────────────────────────────
   NETWORK ILLUSTRATION
   ───────────────────────────────────────────────────────────────────────── */
function NetworkIllustration() {
  const nodes = [
    { x: 95,  y: 110, r: 13, fill: T.accent }, { x: 185, y: 60,  r: 9,  fill: T.green },
    { x: 260, y: 135, r: 19, fill: T.accent }, { x: 350, y: 78,  r: 10, fill: T.blue  },
    { x: 430, y: 145, r: 12, fill: T.green  }, { x: 150, y: 225, r: 11, fill: T.blue  },
    { x: 235, y: 255, r: 8,  fill: T.accent }, { x: 320, y: 240, r: 13, fill: T.green },
    { x: 405, y: 250, r: 9,  fill: T.accent }, { x: 260, y: 320, r: 10, fill: T.blue  },
  ];
  const links = [[2,0],[2,1],[2,3],[2,4],[2,5],[2,6],[2,7],[0,5],[3,4],[5,6],[6,7],[7,8],[6,9],[7,9]];
  return (
    <svg viewBox="0 0 520 380" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      {links.map(([a,b],i) => <line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke={T.textSec} strokeOpacity="0.18" strokeWidth="1.4"/>)}
      {nodes.map((n,i) => <circle key={i} cx={n.x} cy={n.y} r={n.r} fill={n.fill} opacity="0.16"/>)}
      {nodes.map((n,i) => <circle key={`c${i}`} cx={n.x} cy={n.y} r={Math.max(n.r*0.42,4)} fill={n.fill} opacity="0.95"/>)}
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGE STYLES
   ───────────────────────────────────────────────────────────────────────── */
const MembersStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Ubuntu+Sans:ital,wght@0,100..800;1,100..800&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    .mem-page { font-family: ${T.fontDisplay}; overflow-x: hidden; }
    .mem-page img { max-width: 100%; display: block; }
    .mem-page a { color: inherit; text-decoration: none; }
    .mem-page button { font-family: inherit; }
    .mem-container { width: 100%; max-width: 1280px; margin-inline: auto; padding: 0 clamp(16px,4vw,48px); }

    @keyframes mem-fade-up    { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
    @keyframes mem-overlay-in { from{opacity:0} to{opacity:1} }
    @keyframes mem-drawer-in  { from{transform:translateX(-100%)} to{transform:translateX(0)} }
    /* Centering offset (-50%,-50%) is baked into every keyframe step below.
       .mem-modal / .login-gate-modal center themselves with a static
       translate(-50%,-50%); a CSS animation on the same "transform" property
       fully replaces that value for its duration, so the old keyframe
       (translateY/scale only) silently dropped the centering offset while
       animating, then snapped into the correct spot the instant the
       animation ended — that snap was the reported open/flicker glitch. */
    @keyframes mem-modal-in   { from{opacity:0;transform:translate(-50%,-50%) translateY(14px) scale(0.98)} to{opacity:1;transform:translate(-50%,-50%) translateY(0) scale(1)} }
    @keyframes mem-shimmer    { 0%{background-position:-400px 0} 100%{background-position:400px 0} }
    @keyframes mem-pulse      { 0%{transform:scale(1);opacity:0.6} 100%{transform:scale(1.8);opacity:0} }
    @keyframes mem-spin       { to{transform:rotate(360deg)} }

    .mem-reveal { opacity:0; transform:translateY(20px); transition:opacity .55s ease,transform .55s ease; }
    .mem-reveal.visible { opacity:1; transform:translateY(0); }
    .mem-skeleton { background:linear-gradient(90deg,#e9efe9 25%,#dbe6dd 50%,#e9efe9 75%); background-size:800px 100%; animation:mem-shimmer 1.4s ease-in-out infinite; border-radius:8px; }
    .mem-spinner  { width:20px;height:20px;border-radius:50%;border:2px solid rgba(180,95,6,.25);border-top-color:${T.accent};animation:mem-spin .7s linear infinite;display:inline-block; }

    /* ── Primitives ─────────────────────────────────────────────── */
    .gw-card { background:#fff;border:1px solid ${T.border};border-radius:${T.radiusLg};transition:border-color .25s,transform .25s,box-shadow .25s;overflow:hidden; }
    @media(hover:hover){.gw-card:hover{border-color:${T.accentGlow};transform:translateY(-3px);box-shadow:0 14px 30px rgba(15,42,30,.09)}}
    .gw-btn-primary { display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px clamp(18px,2.5vw,26px);background:${T.accent};color:#fff;font-family:${T.fontDisplay};font-weight:600;font-size:14px;border-radius:${T.radiusSm};min-height:48px;white-space:nowrap;box-shadow:0 2px 8px ${T.accentGlow};border:none;cursor:pointer;text-decoration:none;transition:background .2s,transform .2s,box-shadow .2s;-webkit-tap-highlight-color:transparent; }
    .gw-btn-primary:hover { background:${T.accentDim};transform:translateY(-1px);box-shadow:0 8px 18px ${T.accentGlow}; }
    .gw-btn-ghost { display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px clamp(18px,2.5vw,26px);background:#fff;border:1px solid ${T.borderMid};color:${T.textSec};font-family:${T.fontDisplay};font-weight:600;font-size:14px;border-radius:${T.radiusSm};min-height:48px;white-space:nowrap;transition:all .2s;cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent; }
    .gw-btn-ghost:hover { background:${T.surfaceHigh};border-color:${T.accent};color:${T.accentDim};transform:translateY(-1px); }
    .gw-chip { display:inline-flex;align-items:center;gap:8px;padding:5px 13px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.2);color:${T.accentDim};font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;border-radius:100px; }
    .gw-chip::before { content:'';width:6px;height:6px;background:${T.accent};border-radius:50%;animation:mem-pulse 1.5s ease-out infinite;flex-shrink:0; }
    .gw-input { width:100%;padding:11px 14px 11px 40px;font-family:${T.fontDisplay};font-size:14px;color:${T.textPrimary};background:#fff;border:1px solid ${T.borderMid};border-radius:${T.radiusSm};outline:none;transition:border-color .2s,box-shadow .2s;min-height:46px; }
    .gw-input:focus { border-color:${T.accent};box-shadow:0 0 0 3px ${T.accentSubtle}; }

    /* ── Hero ───────────────────────────────────────────────────── */
    .mem-hero { position:relative;background:#f9f8f6;overflow:hidden;border-bottom:1px solid ${T.border}; }
    .mem-hero-inner { position:relative;z-index:2;display:grid;grid-template-columns:1.05fr .95fr;align-items:center;gap:clamp(28px,4vw,64px);width:100%;padding:clamp(48px,7vw,84px) 0 clamp(32px,5vw,56px); }
    .mem-hero-eyebrow { display:inline-flex;align-items:center;gap:8px;font-size:10.5px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${T.accentDim};margin-bottom:12px; }
    .mem-hero-eyebrow-line { width:22px;height:2px;background:${T.accent};border-radius:2px;flex-shrink:0; }
    .mem-hero-title { font-family:${T.fontDisplay};font-weight:800;font-size:clamp(28px,4vw,46px);line-height:1.12;letter-spacing:-.02em;color:${T.textPrimary};margin-bottom:16px; }
    .mem-hero-title-accent { color:${T.accent}; }
    .mem-hero-sub { font-size:clamp(14px,1.2vw,16px);color:${T.textSec};line-height:1.7;max-width:480px;margin-bottom:26px; }
    .mem-hero-actions { display:flex;gap:12px;flex-wrap:wrap; }
    .mem-hero-right { position:relative;display:flex;align-items:center;justify-content:center;min-height:300px; }
    .mem-hero-badge { position:absolute;bottom:6px;left:0;background:#fff;border-radius:12px;padding:10px 16px;box-shadow:0 6px 22px rgba(15,42,30,.13);display:flex;align-items:center;gap:11px;animation:mem-fade-up .7s ease .4s both; }
    .mem-hero-badge-icon { width:38px;height:38px;border-radius:9px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.16);display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .mem-hero-badge-num { font-weight:800;font-size:18px;color:${T.textPrimary};line-height:1; }
    .mem-hero-badge-lbl { font-size:10px;font-weight:600;color:${T.textMuted};text-transform:uppercase;letter-spacing:.5px; }

    /* ── Stats ──────────────────────────────────────────────────── */
    .mem-stats-strip { display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(12px,2vw,18px);margin-top:clamp(-34px,-3vw,-26px);position:relative;z-index:3; }
    .mem-stat-card { background:#fff;border:1px solid ${T.border};border-radius:${T.radiusLg};padding:18px 20px;box-shadow:0 6px 22px rgba(15,42,30,.06);display:flex;align-items:center;gap:13px; }
    .mem-stat-icon { width:42px;height:42px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:${T.surfaceHigh}; }
    .mem-stat-num { font-family:${T.fontDisplay};font-weight:800;font-size:clamp(18px,2vw,22px);color:${T.textPrimary};line-height:1.1; }
    .mem-stat-lbl { font-size:11.5px;color:${T.textMuted};font-weight:600;letter-spacing:.2px; }

    /* ── Directory ──────────────────────────────────────────────── */
    .mem-directory-section { background:${T.bgDeep};padding:clamp(48px,6vw,80px) 0 clamp(56px,7vw,88px); }
    .mem-heading-row { display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:clamp(20px,3vw,30px); }
    .mem-section-eyebrow { display:flex;align-items:center;gap:10px;font-size:10.5px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:${T.accentDim};margin-bottom:8px; }
    .mem-section-eyebrow-line { width:22px;height:2px;background:${T.accent};border-radius:2px; }
    .mem-count-badge { display:inline-flex;align-items:center;padding:3px 11px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.18);color:${T.accentDim};font-size:11.5px;font-weight:700;border-radius:100px;margin-left:12px;vertical-align:middle; }
    .mem-heading-right { display:flex;align-items:center;gap:12px;flex-wrap:wrap;flex-shrink:0; }

    .view-tabs { display:inline-flex;background:${T.surfaceHigh};border:1px solid ${T.border};border-radius:${T.radiusSm};padding:4px;gap:2px; }
    .view-tab { display:inline-flex;align-items:center;gap:7px;padding:8px 16px;border-radius:8px;background:transparent;border:none;color:${T.textSec};font-size:13px;font-weight:600;cursor:pointer;transition:all .18s;-webkit-tap-highlight-color:transparent; }
    .view-tab.active { background:#fff;color:${T.accentDim};box-shadow:0 2px 8px rgba(15,42,30,.08); }

    /* ── Filter panel ───────────────────────────────────────────── */
    .filter-panel { background:#fff;border:1px solid ${T.border};border-radius:${T.radiusLg};padding:clamp(18px,2.5vw,26px);margin-bottom:clamp(20px,3vw,28px);box-shadow:0 2px 14px rgba(15,42,30,.04); }
    .filter-panel-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:10px; }
    .filter-panel-title { font-size:13.5px;font-weight:700;color:${T.textPrimary};display:flex;align-items:center;gap:9px; }
    .filter-panel-title-icon { width:30px;height:30px;border-radius:8px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.18);display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .filter-grid { display:grid;grid-template-columns:repeat(3,1fr);gap:14px;align-items:start; }
    .filter-label { font-size:11px;font-weight:800;letter-spacing:.8px;text-transform:uppercase;color:${T.textMuted};margin-bottom:7px;display:flex;align-items:center;gap:6px; }

    .active-tags-row { display:flex;flex-wrap:wrap;gap:6px;margin-top:14px;padding-top:14px;border-top:1px solid ${T.border};align-items:center; }
    .active-tag { display:inline-flex;align-items:center;gap:5px;padding:4px 8px 4px 11px;border-radius:100px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.2);color:${T.accentDim};font-size:11.5px;font-weight:600;animation:mem-fade-up .15s ease; }
    .active-tag-remove { background:none;border:none;cursor:pointer;color:inherit;font-size:14px;line-height:1;padding:2px;display:flex;align-items:center;opacity:.65;transition:opacity .15s;border-radius:50%;min-width:20px;min-height:20px;justify-content:center; }
    .active-tag-remove:hover { opacity:1; }
    .clear-all-btn { display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:100px;background:#fff2f2;border:1px solid #fecaca;color:#dc2626;font-size:11.5px;font-weight:700;cursor:pointer;transition:all .15s;font-family:${T.fontDisplay};-webkit-tap-highlight-color:transparent; }
    .clear-all-btn:hover { background:#fee2e2; }

    /* ── Multi-select ───────────────────────────────────────────── */
    .ms-trigger { display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:10px 14px;font-family:${T.fontDisplay};font-size:13.5px;font-weight:500;color:${T.textPrimary};background:#fff;border:1px solid ${T.borderMid};border-radius:${T.radius};cursor:pointer;transition:border-color .2s,box-shadow .2s;text-align:left;user-select:none;min-height:46px;-webkit-tap-highlight-color:transparent; }
    .ms-trigger.has-value { border-color:${T.accent};background:${T.accentSubtle};color:${T.accentDim}; }
    .ms-trigger-text { flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
    .ms-count-badge { display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:100px;background:${T.accent};color:#fff;font-size:11px;font-weight:700;flex-shrink:0; }
    .ms-chevron { font-size:10px;color:${T.textMuted};flex-shrink:0;transition:transform .2s; }
    .ms-chevron.open { transform:rotate(180deg); }
    .ms-panel { position:absolute;top:calc(100% + 5px);left:0;right:0;background:#fff;border:1px solid ${T.borderMid};border-radius:${T.radiusSm};box-shadow:0 8px 24px rgba(15,42,30,.13);z-index:50;max-height:240px;overflow-y:auto;animation:mem-fade-up .14s ease; }
    .ms-option { display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;font-size:13px;color:${T.textPrimary};transition:background .12s;user-select:none;min-height:42px; }
    .ms-option:hover { background:${T.accentSubtle}; }
    .ms-option.selected { color:${T.accentDim}; }
    .ms-option.selected .ms-check { background:${T.accent};border-color:${T.accent}; }
    .ms-check { width:16px;height:16px;border-radius:4px;border:1.5px solid ${T.borderMid};flex-shrink:0;display:flex;align-items:center;justify-content:center;transition:background .15s,border-color .15s;color:#fff;font-size:10px; }
    .ms-empty { padding:14px 12px;text-align:center;font-size:12.5px;color:${T.textMuted}; }
    .ms-panel-search { padding:8px;border-bottom:1px solid ${T.border};position:sticky;top:0;background:#fff; }
    .ms-panel-search-input { width:100%;padding:7px 10px;font-family:${T.fontDisplay};font-size:12.5px;border:1px solid ${T.borderMid};border-radius:6px;outline:none;color:${T.textPrimary}; }
    .ms-panel-search-input:focus { border-color:${T.accent}; }

    /* ── Mobile drawer ──────────────────────────────────────────── */
    .mobile-filter-trigger { display:none;width:100%;padding:13px 20px;background:${T.accent};color:#fff;font-family:${T.fontDisplay};font-size:14px;font-weight:700;border-radius:${T.radiusSm};border:none;cursor:pointer;align-items:center;justify-content:center;gap:10px;margin-bottom:16px;box-shadow:0 4px 14px ${T.accentGlow};min-height:50px;-webkit-tap-highlight-color:transparent; }
    .mobile-filter-trigger-badge { background:rgba(255,255,255,.25);color:#fff;border-radius:100px;font-size:11px;font-weight:800;padding:2px 8px;line-height:1.5; }
    .filter-fab { display:none;position:fixed;z-index:200;right:16px;bottom:max(20px,env(safe-area-inset-bottom,20px));padding:12px 20px;border-radius:100px;background:${T.accent};color:#fff;font-family:${T.fontDisplay};font-size:13.5px;font-weight:700;box-shadow:0 6px 20px ${T.accentGlow};border:none;cursor:pointer;align-items:center;gap:8px;min-height:48px;-webkit-tap-highlight-color:transparent; }
    .filter-fab-badge { background:#fff;color:${T.accentDim};border-radius:100px;font-size:11px;font-weight:800;padding:1px 6px;line-height:1.5; }
    .drawer-overlay { display:none;position:fixed;inset:0;z-index:190;background:rgba(0,0,0,.5);animation:mem-overlay-in .2s ease; }
    .drawer-overlay.open { display:block; }
    .drawer-panel { position:fixed;top:0;left:0;bottom:0;z-index:195;width:min(360px,90vw);background:#fff;box-shadow:8px 0 40px rgba(0,0,0,.18);overflow-y:auto;animation:mem-drawer-in .28s cubic-bezier(.22,1,.36,1);display:flex;flex-direction:column; }
    .drawer-panel-inner { flex:1;padding:20px 18px; }
    .drawer-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid ${T.border};position:sticky;top:0;background:#fff;z-index:2; }
    .drawer-title { font-size:15px;font-weight:700;color:${T.textPrimary};display:flex;align-items:center;gap:8px; }
    .drawer-close { width:38px;height:38px;border-radius:8px;border:1px solid ${T.borderMid};background:#fff;color:${T.textSec};font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0; }
    .drawer-close:hover { background:${T.surfaceHigh};color:${T.textPrimary}; }
    .drawer-filter-group { margin-bottom:18px; }
    .drawer-footer { position:sticky;bottom:0;background:#fff;padding:12px 18px;padding-bottom:max(12px,env(safe-area-inset-bottom,12px));border-top:1px solid ${T.border};display:flex;gap:10px; }

    /* ══════════════════ MEMBER CARD ════════════════════════════════ */
    .mem-card-grid { display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(16px,2vw,22px);align-items:stretch; }
    .mem-card { padding:0;display:flex;flex-direction:column;cursor:default; }

    /* Card header band — photo + name + roll */
    .mem-card-header { padding:clamp(18px,2vw,22px) clamp(16px,2vw,20px) 14px;display:flex;align-items:center;gap:14px;border-bottom:1px solid ${T.border}; }
    .mem-card-header-info { flex:1;min-width:0; }
    .mem-card-name { font-family:${T.fontDisplay};font-weight:700;font-size:15px;color:${T.textPrimary};line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .mem-card-roll { display:inline-flex;align-items:center;gap:4px;margin-top:4px;font-size:11.5px;font-weight:700;color:${T.accentDim};background:${T.accentSubtle};border:1px solid rgba(180,95,6,.18);border-radius:6px;padding:2px 8px;letter-spacing:.3px; }

    /* Card body — the 3 info rows */
    .mem-card-body { padding:14px clamp(16px,2vw,20px);display:flex;flex-direction:column;gap:9px;flex:1; }
    .mem-card-info-row { display:flex;align-items:center;gap:14px;font-size:12.5px;color:${T.textSec}; }
    .mem-card-info-icon { display:inline-flex;align-items:center;justify-content:center;color:${T.accentDim};opacity:.85;flex-shrink:0;width:16px; }
    .mem-card-info-label { font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:${T.textMuted};width:44px;flex-shrink:0; }
    .mem-card-info-val { flex:1;color:${T.textPrimary};font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }

    /* Card footer — badge + action */
    .mem-card-footer { padding:12px clamp(16px,2vw,20px);border-top:1px solid ${T.border};display:flex;align-items:center;justify-content:space-between;gap:10px; }
    .mem-card-btn { display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:8px 14px;border-radius:${T.radiusSm};font-size:12px;font-weight:700;cursor:pointer;transition:all .18s;-webkit-tap-highlight-color:transparent;border:none;text-decoration:none;min-height:36px;white-space:nowrap; }
    .mem-card-btn-primary { background:${T.accentSubtle};color:${T.accentDim};border:1px solid rgba(180,95,6,.2); }
    .mem-card-btn-primary:hover { background:${T.accent};color:#fff;border-color:${T.accent}; }
    .mem-card-btn-locked { background:${T.surfaceHigh};color:${T.textMuted};border:1px solid ${T.border};cursor:pointer; }
    .mem-card-btn-locked:hover { background:#f0e8ff;color:#7c3aed;border-color:#c4b5fd; }

    /* ── Avatar ─────────────────────────────────────────────────── */
    .mem-avatar-img { border-radius:50%;object-fit:cover;flex-shrink:0;border:2.5px solid ${T.border}; }
    .mem-avatar-fallback { border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:${T.fontDisplay};font-weight:700;flex-shrink:0; }

    /* ── Membership badge ───────────────────────────────────────── */
    .mem-badge { display:inline-flex;align-items:center;padding:3px 9px;border-radius:100px;font-size:10px;font-weight:700;letter-spacing:.2px;white-space:nowrap; }
    .mem-badge-lifetime { background:${T.greenSubtle};color:#176b3a; }
    .mem-badge-yearly   { background:${T.blueSubtle};color:#155579; }
    .mem-badge-expired  { background:${T.redSubtle};color:#8a1d17; }
    .mem-badge-honorary { background:rgba(124,58,237,.1);color:#5b21b6; }

    /* ══════════════════ TABLE VIEW ═════════════════════════════════ */
    .mem-table-wrap { background:#fff;border:1px solid ${T.border};border-radius:${T.radiusLg};overflow:hidden;box-shadow:0 2px 14px rgba(15,42,30,.04); }
    .mem-table-scroll { overflow-x:auto;overflow-y:auto;max-height:640px;-webkit-overflow-scrolling:touch; }
    .mem-table { width:100%;border-collapse:collapse;min-width:800px; }
    .mem-table thead th { position:sticky;top:0;z-index:2;background:linear-gradient(to right,${T.accentSubtle},#f6f9f7);border-bottom:2px solid rgba(180,95,6,.14);padding:13px 14px;text-align:left;font-size:10.5px;font-weight:800;letter-spacing:.9px;text-transform:uppercase;color:${T.accentDim};white-space:nowrap; }
    .mem-table tbody tr { border-bottom:1px solid ${T.border};transition:background .15s; }
    .mem-table tbody tr:last-child { border-bottom:none; }
    .mem-table tbody tr:hover { background:${T.accentSubtle}; }
    .mem-table tbody td { padding:11px 14px;font-size:13px;color:${T.textSec};vertical-align:middle; }
    .mem-table-name-cell { display:flex;align-items:center;gap:10px; }
    .mem-table-name-text { font-weight:600;font-size:13.5px;color:${T.textPrimary};white-space:nowrap; }
    .mem-table-roll-pill { display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:700;color:${T.accentDim};background:${T.accentSubtle};border:1px solid rgba(180,95,6,.18);border-radius:5px;padding:1px 6px;white-space:nowrap;margin-top:2px; }
    .view-btn { display:inline-flex;align-items:center;gap:5px;padding:6px 28px;border-radius:${T.radiusSm};background:${T.accentSubtle};border:1px solid rgba(180,95,6,.2);color:${T.accentDim};font-size:11.5px;font-weight:700;cursor:pointer;transition:all .18s;white-space:nowrap;min-height:34px; }
    .view-btn:hover { background:${T.accent};color:#fff;border-color:${T.accent}; }
    .view-btn-locked { background:${T.surfaceHigh};border:1px solid ${T.border};color:${T.textMuted}; }
    .view-btn-locked:hover { background:#f0e8ff;color:#7c3aed;border-color:#c4b5fd; }

    /* ── Pagination ─────────────────────────────────────────────── */
    .pg-btn { min-width:40px;height:40px;border-radius:${T.radiusSm};border:1px solid ${T.borderMid};background:#fff;font-family:${T.fontDisplay};font-size:13px;font-weight:500;color:${T.textSec};cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0 10px;transition:all .15s;-webkit-tap-highlight-color:transparent; }
    .pg-btn:hover:not(:disabled) { border-color:${T.accent};color:${T.accentDim}; }
    .pg-btn.active { background:${T.accent};border-color:${T.accent};color:#fff;font-weight:700; }
    .pg-btn:disabled { opacity:.32;cursor:default; }

    /* ── Modals ─────────────────────────────────────────────────── */
    .mem-modal-overlay { position:fixed;inset:0;z-index:9998;background:rgba(10,20,15,.55);animation:mem-overlay-in .2s ease both; }
    .mem-modal { position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:9999;width:min(480px,94vw);max-height:90vh;overflow-y:auto;background:#fff;border-radius:${T.radiusLg};box-shadow:0 24px 60px rgba(0,0,0,.25);padding:clamp(24px,4vw,32px);animation:mem-modal-in .22s cubic-bezier(.22,1,.36,1) both;will-change:transform,opacity; }
    .mem-modal-close { position:absolute;top:16px;right:16px;width:34px;height:34px;border-radius:8px;border:1px solid ${T.borderMid};background:#fff;color:${T.textSec};font-size:16px;display:flex;align-items:center;justify-content:center;cursor:pointer; }
    .mem-modal-close:hover { background:${T.surfaceHigh};color:${T.textPrimary}; }
    .mem-modal-header { display:flex;align-items:center;gap:16px;margin-bottom:20px;padding-right:30px; }
    .mem-modal-name { font-family:${T.fontDisplay};font-weight:800;font-size:19px;color:${T.textPrimary};margin-bottom:3px; }
    .mem-modal-sub { font-size:12px;color:${T.textMuted};margin-bottom:8px;display:flex;align-items:center;gap:6px;flex-wrap:wrap; }
    .mem-modal-body { display:flex;flex-direction:column;border-top:1px solid ${T.border}; }
    .mem-modal-section-title { font-size:10.5px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:${T.accentDim};padding:14px 0 6px; }
    .mem-modal-row { display:flex;align-items:center;justify-content:space-between;padding:11px 0;border-bottom:1px solid ${T.border};font-size:13px;gap:12px; }
    .mem-modal-row:last-child { border-bottom:none; }
    .mem-modal-row span { color:${T.textMuted};font-weight:600;white-space:nowrap;flex-shrink:0; }
    .mem-modal-row strong { color:${T.textPrimary};font-weight:600;text-align:right;word-break:break-all; }
    .mem-modal-actions { display:flex;gap:10px;margin-top:22px; }
    .login-gate-modal { position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:295;width:min(400px,92vw);background:#fff;border-radius:${T.radiusLg};box-shadow:0 24px 60px rgba(0,0,0,.25);padding:clamp(28px,5vw,40px);animation:mem-modal-in .22s cubic-bezier(.22,1,.36,1) both;will-change:transform,opacity;text-align:center; }
    .login-gate-icon { width:72px;height:72px;border-radius:18px;background:${T.accentSubtle};border:1px solid rgba(180,95,6,.18);display:flex;align-items:center;justify-content:center;margin:0 auto 18px; }

    /* ── Empty state ────────────────────────────────────────────── */
    .mem-empty-state { grid-column:1/-1;text-align:center;padding:64px 16px; }
    .mem-empty-icon { width:64px;height:64px;border-radius:16px;background:${T.surfaceHigh};display:flex;align-items:center;justify-content:center;margin:0 auto 18px; }

    /* ══════════════════ RESPONSIVE ═════════════════════════════════ */
    @media(max-width:1100px){ .filter-grid{grid-template-columns:repeat(3,1fr)} .mem-stats-strip{grid-template-columns:repeat(2,1fr);margin-top:clamp(20px,3vw,28px)} }
    @media(max-width:900px){ .mem-hero-inner{grid-template-columns:1fr;gap:32px;padding-top:clamp(36px,6vw,52px)} .mem-hero-right{min-height:220px;order:-1} .mem-hero-badge{position:static;margin-top:14px;display:inline-flex} }
    @media(max-width:860px){ .filter-grid{grid-template-columns:repeat(2,1fr)} }
    @media(max-width:768px){ .mem-card-grid{grid-template-columns:repeat(2,1fr);gap:14px} .filter-panel{display:none} .filter-fab{display:inline-flex} .mobile-filter-trigger{display:inline-flex} .mem-stats-strip{grid-template-columns:repeat(2,1fr)} .mem-heading-row{align-items:flex-start} }
    @media(max-width:640px){ .gw-btn-primary,.gw-btn-ghost{padding:11px 18px;font-size:13px;min-height:44px} .mem-hero-title{font-size:clamp(24px,7vw,32px)} }
    @media(max-width:580px){ .mem-card-grid{grid-template-columns:1fr} .mem-stats-strip{grid-template-columns:1fr 1fr;gap:10px} .mem-stat-card{padding:14px} .view-tabs{width:100%} .view-tab{flex:1;justify-content:center;padding:9px 8px;font-size:12px} .mem-heading-row{flex-direction:column;align-items:stretch} .mem-heading-right{justify-content:space-between} .pg-btn{min-width:36px;height:36px;font-size:12px;padding:0 7px} }
    @media(max-width:420px){ .gw-chip{display:none} }
  `}</style>
);

/* ─────────────────────────────────────────────────────────────────────────
   AVATAR
   ───────────────────────────────────────────────────────────────────────── */
/** Generic silhouette shown whenever a member has no photo, or their photo URL is missing/broken. */
const DEFAULT_AVATAR_SRC = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="#E2E8F0"/>
    <circle cx="50" cy="38" r="18" fill="#94A3B8"/>
    <path d="M50 60c-23 0-40 15-40 38v2h80v-2c0-23-17-38-40-38z" fill="#94A3B8"/>
  </svg>`
);

function Avatar({ name, photo, size = 56 }) {
  const [errored, setErrored] = useState(false);
  const src = photo && !errored ? photo : DEFAULT_AVATAR_SRC;
  return (
    <img
      src={src}
      alt={name}
      className="mem-avatar-img"
      style={{ width: size, height: size }}
      onError={() => setErrored(true)}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MEMBERSHIP BADGE
   ───────────────────────────────────────────────────────────────────────── */
function MembershipBadge({ status, memberType }) {
  // ✅ Use member_type to determine badge
  const meta = membershipMeta(status, memberType);
  return <span className={`mem-badge mem-badge-${meta.cls}`}>{meta.label}</span>;
}

/* ─────────────────────────────────────────────────────────────────────────
   MULTI-SELECT DROPDOWN
   ───────────────────────────────────────────────────────────────────────── */
function MultiSelectDropdown({ label, options, selected, onChange, searchable = false }) {
  const [open, setOpen]   = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);
  useOutsideClick(wrapRef, () => { setOpen(false); setQuery(""); });

  const toggle = useCallback((id) => {
    const next = new Set(selected);
    next.has(String(id)) ? next.delete(String(id)) : next.add(String(id));
    onChange(next);
  }, [selected, onChange]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter(o => o.label.toLowerCase().includes(q));
  }, [options, query, searchable]);

  const triggerText = useMemo(() => {
    if (selected.size === 0) return label;
    if (selected.size === 1) return options.find(o => String(o.id) === [...selected][0])?.label ?? label;
    return `${selected.size} selected`;
  }, [selected, options, label]);

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button type="button" className={`ms-trigger${selected.size > 0 ? " has-value" : ""}`} onClick={() => setOpen(v => !v)}>
        <span className="ms-trigger-text">{triggerText}</span>
        {selected.size > 0 && <span className="ms-count-badge">{selected.size}</span>}
        <span className={`ms-chevron${open ? " open" : ""}`}>▼</span>
      </button>
      {open && (
        <div className="ms-panel">
          {searchable && (
            <div className="ms-panel-search">
              <input type="text" className="ms-panel-search-input" placeholder="Search…" value={query} onChange={e => setQuery(e.target.value)} autoFocus />
            </div>
          )}
          {filtered.length === 0
            ? <div className="ms-empty">No options found</div>
            : filtered.map(o => {
                const sel = selected.has(String(o.id));
                return (
                  <div key={o.id} className={`ms-option${sel ? " selected" : ""}`} onClick={() => toggle(o.id)}>
                    <span className="ms-check">{sel ? "✓" : ""}</span>
                    <span>{o.label}</span>
                  </div>
                );
              })
          }
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   ACTIVE FILTER TAGS
   ───────────────────────────────────────────────────────────────────────── */
function ActiveTag({ label, onRemove }) {
  return (
    <span className="active-tag">
      {label}
      <button className="active-tag-remove" onClick={onRemove}>×</button>
    </span>
  );
}

function ActiveFiltersRow({ filters, onRemoveBatch, onRemoveLocation, onRemoveSearch, onClearAll }) {
  const total = filters.batches.size + filters.locations.size + (filters.search ? 1 : 0);
  if (total === 0) return null;
  return (
    <div className="active-tags-row">
      <span style={{ fontSize: 11, fontWeight: 700, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.6px" }}>Active:</span>
      {filters.search && <ActiveTag label={`"${filters.search}"`} onRemove={onRemoveSearch} />}
      {[...filters.batches].map(b => <ActiveTag key={`b-${b}`} label={`Batch ${b}`} onRemove={() => onRemoveBatch(b)} />)}
      {[...filters.locations].map(l => <ActiveTag key={`l-${l}`} label={l} onRemove={() => onRemoveLocation(l)} />)}
      {total > 1 && <button className="clear-all-btn" onClick={onClearAll}>↺ Clear All ({total})</button>}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   FILTER PANEL (desktop)
   ───────────────────────────────────────────────────────────────────────── */
/* ─────────────────────────────────────────────────────────────────────────
   NEARBY SEARCH PANEL — shared by desktop FilterPanel + mobile drawer
   ───────────────────────────────────────────────────────────────────────── */
function NearbySearchPanel({ nearby, onRequestLocation, onRadiusChange, onSearch, onClear }) {
  const statusMessage = NEARBY_STATUS_MESSAGES[nearby.status] ?? null;
  const isErrorStatus = NEARBY_ERROR_STATUSES.has(nearby.status);

  return (
    <div>
      <span className="filter-label">{Icon.pin} Nearby Members (Current Location)</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button
          type="button"
          className="gw-btn-ghost"
          onClick={onRequestLocation}
          disabled={nearby.status === "locating"}
          style={{ minHeight: 40 }}
        >
          📍 {nearby.status === "locating" ? "Locating…" : "Use My Current Location"}
        </button>
        <select
          className="gw-input"
          style={{ maxWidth: 130, minHeight: 40 }}
          value={nearby.radius}
          onChange={e => onRadiusChange(Number(e.target.value))}
          aria-label="Search radius"
        >
          {RADIUS_OPTIONS_KM.map(r => <option key={r} value={r}>{r} km</option>)}
        </select>
        <button
          type="button"
          className="gw-btn-primary"
          onClick={onSearch}
          disabled={!nearby.coords || nearby.loading}
          style={{ minHeight: 40, opacity: (!nearby.coords || nearby.loading) ? 0.55 : 1, cursor: (!nearby.coords || nearby.loading) ? "not-allowed" : "pointer" }}
        >
          {nearby.loading ? "Searching…" : "Search Nearby"}
        </button>
        {nearby.active && (
          <button type="button" className="clear-all-btn" onClick={onClear}>✕ Clear Nearby</button>
        )}
      </div>

      {statusMessage && (
        <div style={{ fontSize: 12, marginTop: 8, color: isErrorStatus ? T.red : T.textMuted }}>
          {statusMessage}
        </div>
      )}
      {nearby.error && (
        <div style={{ fontSize: 12, marginTop: 8, color: T.red }}>{nearby.error}</div>
      )}
      {nearby.active && !nearby.loading && (
        <div style={{ fontSize: 12, marginTop: 8, color: T.textMuted }}>
          Showing members within {nearby.radius} km of your location
          {nearby.members.length === 0 ? " — none found." : "."}
        </div>
      )}
    </div>
  );
}

function FilterPanel({ filters, options, handlers, nearby, nearbyHandlers }) {
  const activeCount = filters.batches.size + filters.locations.size + (filters.search ? 1 : 0) + (nearby.active ? 1 : 0);
  const hasActive = activeCount > 0;
  return (
    <div className="filter-panel">
      <div className="filter-panel-header">
        <div className="filter-panel-title">
          <div className="filter-panel-title-icon">{Icon.filter}</div>
          Member Filters
          {hasActive && (
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 100, background: T.accent, color: "#fff", marginLeft: 4 }}>
              {activeCount} active
            </span>
          )}
        </div>
        {hasActive && <button onClick={() => { handlers.onReset(); nearbyHandlers.onClear(); }} className="clear-all-btn">↺ Reset All</button>}
      </div>
      <div className="filter-grid">
        <div>
          <span className="filter-label">{Icon.cap} Batch</span>
          <MultiSelectDropdown label="All Batches" options={options.batches} selected={filters.batches} onChange={n => handlers.onChangeSet("batches", n)} searchable={options.batches.length > 8} />
        </div>
        <div>
          <span className="filter-label">{Icon.pin} Location</span>
          <MultiSelectDropdown label="All Locations" options={options.locations} selected={filters.locations} onChange={n => handlers.onChangeSet("locations", n)} searchable={options.locations.length > 8} />
        </div>
        <div>
          <span className="filter-label">{Icon.search} Search</span>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 13, top: "50%", transform: "translateY(-50%)", color: T.textMuted, pointerEvents: "none", display: "flex" }}>{Icon.search}</span>
            <input type="text" className="gw-input" placeholder="Name, roll number, or batch…" value={filters.search} onChange={e => handlers.onChangeSearch(e.target.value)} />
          </div>
        </div>
      </div>
      <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${T.border}` }}>
        <NearbySearchPanel nearby={nearby} onRequestLocation={nearbyHandlers.onRequestLocation} onRadiusChange={nearbyHandlers.onRadiusChange} onSearch={nearbyHandlers.onSearch} onClear={nearbyHandlers.onClear} />
      </div>
      <ActiveFiltersRow
        filters={filters}
        onRemoveBatch={id => handlers.onRemoveFromSet("batches", id)}
        onRemoveLocation={id => handlers.onRemoveFromSet("locations", id)}
        onRemoveSearch={() => handlers.onChangeSearch("")}
        onClearAll={handlers.onReset}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   DRAWER CHECKBOX LIST + MOBILE DRAWER
   ───────────────────────────────────────────────────────────────────────── */
function DrawerCheckboxList({ options, selected, onChange, searchable = false }) {
  const [query, setQuery]       = useState("");
  const [expanded, setExpanded] = useState(false);
  const SHOW_LIMIT = 5;

  const toggle = useCallback((id) => {
    const next = new Set(selected);
    next.has(String(id)) ? next.delete(String(id)) : next.add(String(id));
    onChange(next);
  }, [selected, onChange]);

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    return options.filter(o => o.label.toLowerCase().includes(query.toLowerCase()));
  }, [options, query, searchable]);

  const visible = (!expanded && filtered.length > SHOW_LIMIT) ? filtered.slice(0, SHOW_LIMIT) : filtered;

  return (
    <div style={{ border: `1px solid ${T.border}`, borderRadius: T.radiusSm, overflow: "hidden", background: "#fff" }}>
      {searchable && (
        <div style={{ padding: "7px 10px", borderBottom: `1px solid ${T.border}`, background: T.surfaceHigh }}>
          <input type="text" placeholder="Search…" value={query} onChange={e => setQuery(e.target.value)}
            style={{ width: "100%", padding: "6px 10px", fontFamily: T.fontDisplay, fontSize: 12.5, border: `1px solid ${T.borderMid}`, borderRadius: 6, outline: "none", color: T.textPrimary, background: "#fff" }} />
        </div>
      )}
      {options.length === 0 ? <div style={{ padding: 12, textAlign: "center", fontSize: 12.5, color: T.textMuted }}>No options available</div>
       : filtered.length === 0 ? <div style={{ padding: 12, textAlign: "center", fontSize: 12.5, color: T.textMuted }}>No options found</div>
       : (
        <>
          {visible.map(o => {
            const sel = selected.has(String(o.id));
            return (
              <div key={o.id} onClick={() => toggle(o.id)}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", cursor: "pointer", fontSize: 13.5, color: sel ? T.accentDim : T.textPrimary, background: sel ? T.accentSubtle : "transparent", borderBottom: `1px solid ${T.border}`, minHeight: 44 }}>
                <span style={{ width: 18, height: 18, borderRadius: 4, flexShrink: 0, border: `1.5px solid ${sel ? T.accent : T.borderMid}`, background: sel ? T.accent : "#fff", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 11 }}>
                  {sel ? "✓" : ""}
                </span>
                <span style={{ flex: 1, fontWeight: sel ? 600 : 400 }}>{o.label}</span>
              </div>
            );
          })}
          {filtered.length > SHOW_LIMIT && (
            <button onClick={() => setExpanded(v => !v)} style={{ width: "100%", padding: "9px 12px", background: T.surfaceHigh, border: "none", color: T.accentDim, fontSize: 12.5, fontWeight: 700, cursor: "pointer", textAlign: "center" }}>
              {expanded ? "▲ Show less" : `▼ Show ${filtered.length - SHOW_LIMIT} more`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function MobileFilterDrawer({ open, onClose, filters, options, handlers, nearby, nearbyHandlers }) {
  useLockBodyScroll(open);
  useEscapeKey(open, onClose);
  const total = filters.batches.size + filters.locations.size + (filters.search ? 1 : 0) + (nearby.active ? 1 : 0);
  if (!open) return null;
  return (
    <>
      <div className="drawer-overlay open" onClick={onClose} />
      <div className="drawer-panel" role="dialog" aria-modal="true">
        <div className="drawer-panel-inner">
          <div className="drawer-header">
            <span className="drawer-title">
              {Icon.filter} Filter Members
              {total > 0 && <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 100, background: T.accent, color: "#fff" }}>{total} active</span>}
            </span>
            <button className="drawer-close" onClick={onClose}>✕</button>
          </div>
          <ActiveFiltersRow
            filters={filters}
            onRemoveBatch={id => handlers.onRemoveFromSet("batches", id)}
            onRemoveLocation={id => handlers.onRemoveFromSet("locations", id)}
            onRemoveSearch={() => handlers.onChangeSearch("")}
            onClearAll={handlers.onReset}
          />
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 18 }}>
            {[
              { icon: Icon.cap, title: "Batch",    key: "batches" },
              { icon: Icon.pin, title: "Location", key: "locations" },
            ].map(({ icon, title, key }) => (
              <div key={key} className="drawer-filter-group">
                <span className="filter-label">{icon} {title}</span>
                <DrawerCheckboxList options={options[key]} selected={filters[key]} onChange={n => handlers.onChangeSet(key, n)} searchable={options[key].length > 5} />
              </div>
            ))}
            <div className="drawer-filter-group">
              <span className="filter-label">{Icon.search} Search</span>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: T.textMuted, pointerEvents: "none", display: "flex" }}>{Icon.search}</span>
                <input type="text" className="gw-input" placeholder="Name, roll number, or batch…" value={filters.search} onChange={e => handlers.onChangeSearch(e.target.value)} />
              </div>
            </div>
            <div className="drawer-filter-group">
              <NearbySearchPanel nearby={nearby} onRequestLocation={nearbyHandlers.onRequestLocation} onRadiusChange={nearbyHandlers.onRadiusChange} onSearch={nearbyHandlers.onSearch} onClear={nearbyHandlers.onClear} />
            </div>
          </div>
        </div>
        <div className="drawer-footer">
          {total > 0 && <button onClick={() => { handlers.onReset(); nearbyHandlers.onClear(); }} className="clear-all-btn" style={{ flex: "1 1 auto", justifyContent: "center", minHeight: 44 }}>↺ Clear All ({total})</button>}
          <button onClick={onClose} className="gw-btn-primary" style={{ flex: "2 1 auto", minHeight: 44 }}>✓ Apply &amp; View Results</button>
        </div>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LOGIN GATE MODAL
   ───────────────────────────────────────────────────────────────────────── */
function LoginGateModal({ memberName, onClose, onLogin }) {
  useLockBodyScroll(true);
  useEscapeKey(true, onClose);
  return (
    <>
      <div className="mem-modal-overlay" onClick={onClose} />
      <div className="login-gate-modal" role="dialog" aria-modal="true">
        <button className="mem-modal-close" onClick={onClose}>✕</button>
        <div className="login-gate-icon">{Icon.lock}</div>
        <h2 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: 20, color: T.textPrimary, marginBottom: 8 }}>Members Only</h2>
        <p style={{ fontSize: 14, color: T.textSec, lineHeight: 1.65, marginBottom: 6 }}>
          Full profile details for <strong style={{ color: T.textPrimary }}>{memberName}</strong> — including contact information — are only visible to logged-in KUBAA members.
        </p>
        <p style={{ fontSize: 13, color: T.textMuted, marginBottom: 26 }}>Please log in to access the complete directory.</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <button className="gw-btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={onLogin}>Log In to View Profile</button>
          <button className="gw-btn-ghost"   style={{ width: "100%", justifyContent: "center" }} onClick={onClose}>Maybe Later</button>
        </div>
        <p style={{ fontSize: 12, color: T.textMuted, marginTop: 16 }}>
          Not a member yet?{" "}
          <Link to="/member/register" style={{ color: T.accent, fontWeight: 600 }} onClick={onClose}>Join KUBAA →</Link>
        </p>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MEMBER DETAIL MODAL (authenticated)
   ───────────────────────────────────────────────────────────────────────── */
function MemberDetailModal({ memberId, memberPreview, onClose }) {
  const [detail, setDetail]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  useLockBodyScroll(true);
  useEscapeKey(true, onClose);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetchMemberDetail(memberId, controller.signal)
      .then(d => { if (!controller.signal.aborted) { setDetail(d); setLoading(false); } })
      .catch(e => {
        if (controller.signal.aborted || e.name === "AbortError") return; // request was superseded/cancelled — not a real error
        setError(e.message);
        setLoading(false);
      });

    // Aborting on cleanup guarantees a stale request (e.g. from a fast
    // second effect run, or the modal closing mid-fetch) can never resolve
    // into a setState call — no duplicate/late state updates, ever.
    return () => controller.abort();
  }, [memberId]);

  const m = detail ?? memberPreview;

  // ✅ Get membership status label and badge class based on member_type
  const getMembershipInfo = (member) => {
    // member_type = 100 → Lifetime Member (green)
    if (member?.member_type === 100) {
      return { label: "Lifetime Member", cls: "mem-badge-lifetime" };
    }
    // member_type = 99, 0, or anything else → General Member (blue)
    return { label: "General Member", cls: "mem-badge-yearly" };
  };

  const membershipInfo = getMembershipInfo(m);

  return (
    <>
      <div className="mem-modal-overlay" onClick={onClose} />
      <div className="mem-modal" role="dialog" aria-modal="true">
        <button className="mem-modal-close" onClick={onClose}>✕</button>
        {loading ? (
          <div style={{ textAlign: "center", padding: "48px 0" }}>
            <span className="mem-spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            <p style={{ marginTop: 14, color: T.textMuted, fontSize: 13 }}>Loading profile…</p>
          </div>
        ) : error ? (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <p style={{ color: T.red, fontSize: 13.5, marginBottom: 18 }}>Failed to load profile. Please try again.</p>
            <button className="gw-btn-ghost" onClick={onClose}>Close</button>
          </div>
        ) : (
          <>
            <div className="mem-modal-header">
              <Avatar name={m.name} photo={m.photo} size={80} />
              <div>
                <div className="mem-modal-name">{m.name}</div>
                <div className="mem-modal-sub">
                  {m.student_id && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: T.accentSubtle, border: `1px solid rgba(180,95,6,.2)`, borderRadius: 6, padding: "2px 8px", color: T.accentDim, fontWeight: 700, fontSize: 12 }}>
                      {Icon.id} Roll: {m.student_id}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mem-modal-body">
              {m.membership_status_code !== undefined && m.membership_status_code !== null && (
                <div className="mem-modal-row">
                  <span>Membership Status</span>
                  <strong>
                    {m.membership_status_code === 1 ? "Active" :
                     m.membership_status_code === 0 ? "Expired" :
                     m.membership_status_code === -1 ? "Pending Payment" : "Unknown"}
                  </strong>
                </div>
              )}

              {/* ── Academic Info ── */}
              <div className="mem-modal-section-title">Academic Info</div>
              {m.student_id && (
                <div className="mem-modal-row">
                  <span>Roll Number</span>
                  <strong>{m.student_id}</strong>
                </div>
              )}
              <div className="mem-modal-row">
                <span>Batch</span>
                <strong>{m.batch ?? "—"}</strong>
              </div>
              <div className="mem-modal-row">
                <span>Degree</span>
                <strong>{m.degree ?? "—"}</strong>
              </div>

              {/* ── Contact & Personal ── */}
              <div className="mem-modal-section-title">Contact & Personal</div>
              <div className="mem-modal-row">
                <span>Email</span>
                <strong>
                  {m.email ? (
                    <a href={`mailto:${m.email}`} style={{ color: T.accent }}>
                      {m.email}
                    </a>
                  ) : "Not provided"}
                </strong>
              </div>
              <div className="mem-modal-row">
                <span>Phone</span>
                <strong>
                  {m.phone ? (
                    <a href={`tel:${m.phone}`} style={{ color: T.accent }}>
                      {m.phone}
                    </a>
                  ) : "Not provided"}
                </strong>
              </div>
              <div className="mem-modal-row">
                <span>Location</span>
                <strong>{m.location ?? "—"}</strong>
              </div>
              {m.gender && (
                <div className="mem-modal-row">
                  <span>Gender</span>
                  <strong>{m.gender}</strong>
                </div>
              )}
              {m.dob && (
                <div className="mem-modal-row">
                  <span>Date of Birth</span>
                  <strong>{m.dob}</strong>
                </div>
              )}
              {m.blood_group && (
                <div className="mem-modal-row">
                  <span>Blood Group</span>
                  <strong style={{ color: T.red }}>{m.blood_group}</strong>
                </div>
              )}

              {/* ── Additional Details ── */}
              {m.detail && (
                <>
                  <div className="mem-modal-section-title">Additional Details</div>
                  {m.detail.father_name && (
                    <div className="mem-modal-row">
                      <span>Father's Name</span>
                      <strong>{m.detail.father_name}</strong>
                    </div>
                  )}
                  {m.detail.mother_name && (
                    <div className="mem-modal-row">
                      <span>Mother's Name</span>
                      <strong>{m.detail.mother_name}</strong>
                    </div>
                  )}
                  {m.detail.emergency_mobile && (
                    <div className="mem-modal-row">
                      <span>Emergency Mobile</span>
                      <strong>{m.detail.emergency_mobile}</strong>
                    </div>
                  )}
                  {m.detail.marital_status && (
                    <div className="mem-modal-row">
                      <span>Marital Status</span>
                      <strong>{m.detail.marital_status}</strong>
                    </div>
                  )}
                  {m.detail.highest_degree && (
                    <div className="mem-modal-row">
                      <span>Highest Degree</span>
                      <strong>{m.detail.highest_degree}</strong>
                    </div>
                  )}
                  {m.detail.profession && (
                    <div className="mem-modal-row">
                      <span>Profession</span>
                      <strong>{m.detail.profession}</strong>
                    </div>
                  )}
                  {m.detail.profession_details && (
                    <>
                      {m.detail.profession_details.detail_1 && (
                        <div className="mem-modal-row">
                          <span>Designation / Research</span>
                          <strong>{m.detail.profession_details.detail_1}</strong>
                        </div>
                      )}
                      {m.detail.profession_details.detail_2 && (
                        <div className="mem-modal-row">
                          <span>Sector / Institute</span>
                          <strong>{m.detail.profession_details.detail_2}</strong>
                        </div>
                      )}
                      {m.detail.profession_details.detail_3 && (
                        <div className="mem-modal-row">
                          <span>Organization / Country</span>
                          <strong>{m.detail.profession_details.detail_3}</strong>
                        </div>
                      )}
                    </>
                  )}
                  {(m.detail.social_links?.facebook || m.detail.social_links?.linkedin || m.detail.social_links?.twitter) && (
                    <div className="mem-modal-row">
                      <span>Social</span>
                      <strong style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        {m.detail.social_links.linkedin && (
                          <a href={m.detail.social_links.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: T.blue, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            LinkedIn
                          </a>
                        )}
                        {m.detail.social_links.facebook && (
                          <a href={m.detail.social_links.facebook} target="_blank" rel="noopener noreferrer" style={{ color: T.blue, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            Facebook
                          </a>
                        )}
                        {m.detail.social_links.twitter && (
                          <a href={m.detail.social_links.twitter} target="_blank" rel="noopener noreferrer" style={{ color: T.blue, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            Twitter
                          </a>
                        )}
                      </strong>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mem-modal-actions">
              {m.email ? (
                <a href={`mailto:${m.email}`} className="gw-btn-primary" style={{ flex: 1, color: "#fff" }}>
                  {Icon.mail} Send Email
                </a>
              ) : m.phone ? (
                <a href={`tel:${m.phone}`} className="gw-btn-primary" style={{ flex: 1 }}>
                  {Icon.phone} Call
                </a>
              ) : (
                <button className="gw-btn-primary" style={{ flex: 1, opacity: .55, cursor: "default" }} disabled>
                  No contact info
                </button>
              )}
              <button className="gw-btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   MEMBER CARD  ← redesigned with header / body / footer
   ───────────────────────────────────────────────────────────────────────── */
const MemberCard = memo(function MemberCard({ member: m, onView, isAuthenticated }) {
  return (
    <div className="gw-card mem-card">
      {/* ── Header: photo + name + roll ── */}
      <div className="mem-card-header">
        <Avatar name={m.name} photo={m.photo} size={52} />
        <div className="mem-card-header-info">
          <div className="mem-card-name" title={m.name}>{m.name}</div>
          {m.student_id && (
            <div className="mem-card-roll">
              {Icon.id} {m.student_id}
            </div>
          )}
        </div>
      </div>

      {/* ── Body: degree · batch · membership ── */}
      <div className="mem-card-body">
        <div className="mem-card-info-row">
          <span className="mem-card-info-icon">{Icon.cap}</span>
          <span className="mem-card-info-label">Degree</span>
          <span className="mem-card-info-val">{m.degree}</span>
        </div>
        <div className="mem-card-info-row">
          <span className="mem-card-info-icon">{Icon.cap}</span>
          <span className="mem-card-info-label">Batch</span>
          <span className="mem-card-info-val">{m.batch ?? "—"}</span>
        </div>
        <div className="mem-card-info-row">
          <span className="mem-card-info-icon">{Icon.pin}</span>
          <span className="mem-card-info-label">Location</span>
          <span className="mem-card-info-val">
            {m.location}
            {typeof m.distance_km === "number" && (
              <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, color: T.accentDim, background: T.accentSubtle, border: "1px solid rgba(180,95,6,.18)", borderRadius: 100, padding: "1px 8px", whiteSpace: "nowrap" }}>
                {m.distance_km < 1 ? "< 1 km away" : `${m.distance_km.toFixed(1)} km away`}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* ── Footer: action button ── */}
      <div className="mem-card-footer" style={{ justifyContent: "flex-end" }}>
        <button
          type="button"
          className={`mem-card-btn ${isAuthenticated ? "mem-card-btn-primary" : "mem-card-btn-locked"}`}
          onClick={() => onView(m)}
          style={{ width: "100%", justifyContent: "center" }}
        >
          {isAuthenticated ? "View Profile" : "🔒 Login to View Profile"}
        </button>
      </div>
    </div>
  );
});

function CardSkeletons({ count }) {
  return Array.from({ length: count }).map((_, i) => (
    <div key={i} className="gw-card mem-card" style={{ cursor: "default" }}>
      <div className="mem-card-header" style={{ gap: 14 }}>
        <div className="mem-skeleton" style={{ width: 52, height: 52, borderRadius: "50%", flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="mem-skeleton" style={{ height: 14, width: "70%", marginBottom: 8 }} />
          <div className="mem-skeleton" style={{ height: 20, width: "40%", borderRadius: 6 }} />
        </div>
      </div>
      <div className="mem-card-body">
        {[0,1,2].map(j => <div key={j} className="mem-skeleton" style={{ height: 14, width: ["55%","35%","65%"][j], borderRadius: 6 }} />)}
      </div>
      <div className="mem-card-footer" style={{ justifyContent: "flex-end" }}>
        <div className="mem-skeleton" style={{ height: 36, width: "100%", borderRadius: 10 }} />
      </div>
    </div>
  ));
}

/* ─────────────────────────────────────────────────────────────────────────
   TABLE VIEW  ← columns: Photo+Name+Roll | Degree | Batch | Membership | Action
   ───────────────────────────────────────────────────────────────────────── */
function TableView({ members, onView, isAuthenticated }) {
  return (
    <div className="mem-table-wrap">
      <div className="mem-table-scroll">
        <table className="mem-table">
          <thead>
            <tr>
              <th style={{ width: "30%" }}>Member</th>
              <th style={{ width: 90  }}>Batch</th>
              <th style={{ width: 90  }}>Degree</th>
              <th style={{ width: 160 }}>Location</th>
              <th style={{ width: 110, textAlign: "center" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {members.map(m => (
              <tr key={m.id}>
                <td>
                  <div className="mem-table-name-cell">
                    <Avatar name={m.name} photo={m.photo} size={38} />
                    <div>
                      <div className="mem-table-name-text">{m.name}</div>
                      {m.student_id && (
                        <div className="mem-table-roll-pill">
                          {Icon.id} {m.student_id}
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td style={{ color: T.accentDim, fontWeight: 700 }}>{m.batch ?? "—"}</td>
                <td style={{ color: T.textPrimary, fontWeight: 600 }}>{m.degree}</td>
                <td style={{ color: T.textSec }}>{m.location ?? "—"}</td>
                <td style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    className={`view-btn${!isAuthenticated ? " view-btn-locked" : ""}`}
                    onClick={() => onView(m)}
                  >
                    {isAuthenticated ? "View →" : "🔒 Login"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGINATION
   ───────────────────────────────────────────────────────────────────────── */
function Pagination({ current, last, onPage }) {
  if (last <= 1) return null;
  const pages = [];
  for (let i = 1; i <= last; i++) {
    if (i === 1 || i === last || Math.abs(i - current) <= 2) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: "clamp(32px,5vw,48px)", flexWrap: "wrap", alignItems: "center" }}>
      <button className="pg-btn" disabled={current === 1} onClick={() => onPage(current - 1)}>← Prev</button>
      {pages.map((p, i) => p === "…"
        ? <span key={`e${i}`} style={{ padding: "0 6px", color: T.textMuted }}>…</span>
        : <button key={p} className={`pg-btn${p === current ? " active" : ""}`} onClick={() => onPage(p)}>{p}</button>
      )}
      <button className="pg-btn" disabled={current === last} onClick={() => onPage(current + 1)}>Next →</button>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   EMPTY STATE
   ───────────────────────────────────────────────────────────────────────── */
function EmptyState({ hasFilters }) {
  return (
    <div className="mem-empty-state">
      <div className="mem-empty-icon">{Icon.users}</div>
      <h3 style={{ fontFamily: T.fontDisplay, fontWeight: 700, fontSize: 19, color: T.textSec, marginBottom: 8 }}>
        {hasFilters ? "No members match your filters" : "No members found"}
      </h3>
      <p style={{ fontSize: 13.5, color: T.textMuted, lineHeight: 1.6 }}>
        {hasFilters ? "Try adjusting your search or filter criteria." : "Members will appear here once the directory is published."}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   STATS STRIP
   ───────────────────────────────────────────────────────────────────────── */
function StatsStrip({ stats }) {
  const items = [
    { icon: Icon.users,  iconBg: T.accentSubtle,             num: stats.total,       label: "Registered Members" },
    { icon: Icon.layers, iconBg: T.greenSubtle,              num: stats.batches,     label: "Batches Represented" },
    { icon: Icon.globe,  iconBg: T.blueSubtle,               num: stats.locations,   label: "Cities Worldwide" },
    { icon: Icon.badge,  iconBg: "rgba(124,58,237,0.09)",    num: stats.professions, label: "Professions" },
  ];
  return (
    <div className="mem-container">
      <div className="mem-stats-strip">
        {items.map((s, i) => (
          <div key={i} className="mem-stat-card">
            <div className="mem-stat-icon" style={{ background: s.iconBg }}>{s.icon}</div>
            <div>
              <div className="mem-stat-num">{s.num}+</div>
              <div className="mem-stat-lbl">{s.label}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   HERO
   ───────────────────────────────────────────────────────────────────────── */
function MembersHero({ totalCount }) {
  return (
    <section className="mem-hero">
      <div className="mem-container">
        <div className="mem-hero-inner">
          <div>
            <div className="mem-hero-eyebrow"><span className="mem-hero-eyebrow-line" />Alumni Network</div>
            <h1 className="mem-hero-title">KUBAA Members<br /><span className="mem-hero-title-accent">Directory</span></h1>
            <p className="mem-hero-sub">
              Explore and connect with members of the Khulna University Biotechnology &amp; Genetic Engineering Alumni Association from various batches, professions, and locations.
            </p>
            <div className="mem-hero-actions">
              <Link to="/member/register" className="gw-btn-primary" style={{ color: "#fff" }}>Join KUBAA →</Link>
              <a href="#mem-directory" className="gw-btn-ghost">Browse Directory</a>
            </div>
          </div>
          <div className="mem-hero-right">
            <NetworkIllustration />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═════════════════════════════════════════════════════════════════════════
   MAIN EXPORT
   ═════════════════════════════════════════════════════════════════════════ */
export default function Members() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { members, loading } = useMembersData();
  const { nearby, requestLocation, setRadius, runSearch, clear: clearNearby } = useNearbyMembers();

  const [filters, setFilters] = useState({
    search: "", batches: new Set(), locations: new Set(),
  });
  const [page, setPage]             = useState(1);
  const [view, setView]             = useState("card");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeView, setActiveView] = useState(null); // { type:'detail'|'gate', member }

  const debouncedSearch = useDebounce(filters.search, 300);
  const headingRef      = useReveal();

  /* ── Filter options ── */
  const options = useMemo(() => ({
    batches:   generateBatchRange().map(b => ({ id: String(b), label: `Batch ${b}` })),
    locations: uniqueSortedStrings(members.map(m => m.location)).map(l => ({ id: l, label: l })),
  }), [members]);

  /* ── Nearby search handlers (additive filter — everything else below
        keeps working exactly as before whether or not it's active). ── */
  const handleNearbySearch = useCallback(() => {
    if (!nearby.coords) return;
    runSearch(nearby.coords, nearby.radius);
  }, [nearby.coords, nearby.radius, runSearch]);
  const nearbyHandlers = {
    onRequestLocation: requestLocation,
    onRadiusChange: setRadius,
    onSearch: handleNearbySearch,
    onClear: clearNearby,
  };

  /* ── Filtered & sorted list — search covers name, student id, and batch only.
        Sorted by Batch ascending, then Name ascending (client requirement),
        unless a Nearby search is active, in which case the backend's
        closest-first order (via distance_km) is preserved instead. ── */
  const filtered = useMemo(() => {
    const source = nearby.active ? nearby.members : members;
    const q = debouncedSearch.trim().toLowerCase();
    const list = source.filter(m => {
      if (filters.batches.size    && !filters.batches.has(String(m.batch)))  return false;
      if (filters.locations.size  && !filters.locations.has(m.location))    return false;
      if (q) {
        const hay = `${m.name} ${m.student_id ?? ""} ${m.batch ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (nearby.active) return list; // already sorted closest-first by the backend
    return list.sort((a, b) => {
      const batchDiff = (a.batch ?? 0) - (b.batch ?? 0);
      if (batchDiff !== 0) return batchDiff;
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [members, filters, debouncedSearch, nearby.active, nearby.members]);

  useEffect(() => { setPage(1); }, [filters, nearby.active]);

  const lastPage  = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currPage  = Math.min(page, lastPage);
  const pageItems = useMemo(() => filtered.slice((currPage - 1) * PER_PAGE, currPage * PER_PAGE), [filtered, currPage]);

  const stats = useMemo(() => ({
    total:       members.length,
    batches:     new Set(members.map(m => m.batch).filter(Boolean)).size,
    locations:   new Set(members.map(m => m.location).filter(Boolean)).size,
    professions: new Set(members.map(m => m.designation).filter(Boolean)).size,
  }), [members]);

  /* ── Handlers ── */
  const handleChangeSet     = useCallback((key, v) => setFilters(f => ({ ...f, [key]: v })), []);
  const handleChangeSearch  = useCallback((v) => setFilters(f => ({ ...f, search: v })), []);
  const handleRemoveFromSet = useCallback((key, id) => setFilters(f => { const n = new Set(f[key]); n.delete(String(id)); return { ...f, [key]: n }; }), []);
  const handleReset         = useCallback(() => { setFilters({ search: "", batches: new Set(), locations: new Set() }); setPage(1); }, []);
  const filterHandlers      = { onChangeSet: handleChangeSet, onChangeSearch: handleChangeSearch, onRemoveFromSet: handleRemoveFromSet, onReset: handleReset };

  const handleViewMember = useCallback((member) => {
    const nextType = isAuthenticated ? "detail" : "gate";
    setActiveView(curr => {
      // Same member + same view already open — skip the redundant state
      // update so a fast double-click can't queue a second open/animation.
      if (curr && curr.type === nextType && curr.member?.id === member.id) return curr;
      return { type: nextType, member };
    });
  }, [isAuthenticated]);

  const handleCloseModal = useCallback(() => setActiveView(null), []);

  const totalActiveFilters = filters.batches.size + filters.locations.size + (filters.search ? 1 : 0) + (nearby.active ? 1 : 0);
  const hasFilters         = totalActiveFilters > 0;

  return (
    <div className="mem-page">
      <MembersStyles />
      <MembersHero totalCount={stats.total} />
      <StatsStrip stats={stats} />

      <section className="mem-directory-section" id="mem-directory">
        <div className="mem-container">
          <button className="mobile-filter-trigger" onClick={() => setDrawerOpen(true)}>
            {Icon.filter} Filter Members
            {totalActiveFilters > 0 && <span className="mobile-filter-trigger-badge">{totalActiveFilters} active</span>}
          </button>

          <FilterPanel filters={filters} options={options} handlers={filterHandlers} nearby={nearby} nearbyHandlers={nearbyHandlers} />

          <div className="mem-reveal mem-heading-row" ref={headingRef}>
            <div>
              <div className="mem-section-eyebrow"><span className="mem-section-eyebrow-line" />Browse Directory</div>
              <h2 style={{ fontFamily: T.fontDisplay, fontWeight: 800, fontSize: "clamp(22px,3.2vw,32px)", lineHeight: 1.15, letterSpacing: "-.02em", color: T.textPrimary, display: "flex", alignItems: "center", flexWrap: "wrap" }}>
                All Members
                <span className="mem-count-badge">{filtered.length} Member{filtered.length !== 1 ? "s" : ""}</span>
              </h2>
            </div>
            <div className="mem-heading-right">
              {!isAuthenticated && (
                <span style={{ fontSize: 12, color: T.textMuted, background: T.surfaceHigh, padding: "5px 12px", borderRadius: 100, border: `1px solid ${T.border}`, display: "flex", alignItems: "center", gap: 5 }}>
                  🔒 <Link to="/member/login" style={{ color: T.accent, fontWeight: 600 }}>Log in</Link> to view full profiles
                </span>
              )}
              <div className="view-tabs">
                <button className={`view-tab${view === "card"  ? " active" : ""}`} onClick={() => setView("card")} >{Icon.grid} Card View</button>
                <button className={`view-tab${view === "table" ? " active" : ""}`} onClick={() => setView("table")}>{Icon.rows} Table View</button>
              </div>
            </div>
          </div>

          {view === "card" ? (
            <div className="mem-card-grid">
              {loading
                ? <CardSkeletons count={PER_PAGE} />
                : pageItems.length === 0
                  ? <EmptyState hasFilters={hasFilters} />
                  : pageItems.map(m => <MemberCard key={m.id} member={m} onView={handleViewMember} isAuthenticated={isAuthenticated} />)
              }
            </div>
          ) : loading ? (
            <div style={{ padding: "16px 0" }}>
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="mem-skeleton" style={{ height: 56, marginBottom: 7, borderRadius: 8 }} />)}
            </div>
          ) : pageItems.length === 0 ? (
            <div className="mem-card-grid"><EmptyState hasFilters={hasFilters} /></div>
          ) : (
            <TableView members={pageItems} onView={handleViewMember} isAuthenticated={isAuthenticated} />
          )}

          {!loading && <Pagination current={currPage} last={lastPage} onPage={setPage} />}
        </div>
      </section>

      <button className="filter-fab" onClick={() => setDrawerOpen(true)}>
        {Icon.filter} Filters
        {totalActiveFilters > 0 && <span className="filter-fab-badge">{totalActiveFilters}</span>}
      </button>

      <MobileFilterDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} filters={filters} options={options} handlers={filterHandlers} nearby={nearby} nearbyHandlers={nearbyHandlers} />

      {activeView?.type === "gate" && (
        <LoginGateModal memberName={activeView.member.name} onClose={handleCloseModal} onLogin={() => { handleCloseModal(); navigate("/member/login"); }} />
      )}
      {activeView?.type === "detail" && (
        <MemberDetailModal memberId={activeView.member.id} memberPreview={activeView.member} onClose={handleCloseModal} />
      )}
    </div>
  );
}