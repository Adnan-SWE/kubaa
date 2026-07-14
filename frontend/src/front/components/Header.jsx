// src/front/components/Header.jsx

import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/images/logo.png";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  {
    label: "About",
    dropdown: [
      { label: "About KUBAA", href: "/about" },
      { label: "BGE Discipline", href: "/about/bge" },
      { label: "Our Responsibilities", href: "/about/responsibilities" },
      { label: "Messages", href: "/messages" },
      { label: "Committee", href: "/committee" },
    ],
  },
  { label: "Members", href: "/members" },
  { label: "Events", href: "/events" },
  { label: "Activities", href: "/activities" },
  { label: "News", href: "/news" },
  {
    label: "Gallery",
    dropdown: [
      { label: "Photos", href: "/gallery" },
      { label: "Videos", href: "/gallery/videos" },
    ],
  },
  { label: "Contact", href: "/contact" },
];

// ─── Member Dropdown Menu Items ──────────────────────────────────────────
const MEMBER_MENU_ITEMS = [
  { 
    label: "My Dashboard", 
    href: "/member/dashboard", 
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    )
  },
  { label: "My Profile", href: "/member/profile", icon: "👤" },
  { label: "My Publications", href: "/member/publications", icon: "📄" },
  { label: "My Payments", href: "/member/payments", icon: "💳" },
  { label: "Membership Status", href: "/member/membership", icon: "🏅" },
  { label: "Change Password", href: "/member/change-password", icon: "🔒" },
  { label: "Sign Out", href: "#", icon: "🚪", action: "logout" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileExpanded, setMobileExpanded] = useState({});
  const [isMemberMenuOpen, setIsMemberMenuOpen] = useState(false);
  const memberMenuRef = useRef(null);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, isMember, member, memberLogout, user } = useAuth();

  // Get the current user (member or admin)
  const currentUser = member || user;
  const isMemberLoggedIn = isMember && currentUser;

  // ─── Click outside handler for member menu ─────────────────────────────
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (memberMenuRef.current && !memberMenuRef.current.contains(event.target)) {
        setIsMemberMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ─── Handle scroll effect ──────────────────────────────────────────────
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    fn();
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  // ─── Handle body scroll lock for mobile menu ──────────────────────────
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  // ─── Navigation helpers ────────────────────────────────────────────────

  /**
   * Normalise a pathname by stripping a trailing slash (unless it is the
   * root "/") so that "/about/" and "/about" are treated identically.
   */
  const normalisePath = (p) =>
    p !== "/" && p.endsWith("/") ? p.slice(0, -1) : p;

  /**
   * Returns true when `href` matches the current `pathname`.
   *
   * @param {string}  href      - The nav item's href.
   * @param {string}  pathname  - The current location.pathname.
   * @param {boolean} exactOnly - When true, only an exact match counts (used
   *                              for submenu/leaf items so that "/about" does
   *                              NOT stay active while "/about/responsibilities"
   *                              is the current route).
   *
   * Rules:
   *  - The root "/" always matches exactly regardless of exactOnly.
   *  - Dynamic-segment hrefs (containing ":") and "#" are always skipped.
   *  - Both values are normalised (trailing slash stripped) before comparison.
   *  - In prefix mode the next character must be "/" so "/about" does NOT
   *    accidentally match "/about-us".
   */
  const isPathActive = (href, pathname, exactOnly = false) => {
    if (!href || href === "#" || href.includes(":")) return false;
    const normHref = normalisePath(href);
    const normPath = normalisePath(pathname);
    if (normHref === "/") return normPath === "/";
    if (exactOnly) return normPath === normHref;
    return (
      normPath === normHref ||
      normPath.startsWith(normHref + "/")
    );
  };

  /**
   * Returns true when a top-level nav item (or any of its children) is active.
   *
   * - Plain href items use prefix matching so child routes keep the tab lit.
   * - Dropdown children use exactOnly=true so only one submenu row is ever
   *   active at a time (prevents a shorter sibling href bleeding into deeper
   *   routes, e.g. "/about" must NOT stay active on "/about/responsibilities").
   */
  const isNavItemActive = (item) => {
    if (item.href) return isPathActive(item.href, location.pathname);
    if (item.dropdown) {
      return item.dropdown.some((sub) =>
        isPathActive(sub.href, location.pathname, true)
      );
    }
    return false;
  };

  // ─── Logout handler ─────────────────────────────────────────────────────
  const handleLogout = async () => {
    setIsMemberMenuOpen(false);
    await memberLogout();
    navigate("/member/login");
  };

  // ─── Member menu item click handler ────────────────────────────────────
  const handleMemberMenuItemClick = (item) => {
    setIsMemberMenuOpen(false);
    
    if (item.action === "logout") {
      handleLogout();
      return;
    }
    
    navigate(item.href);
  };

  // ─── Get member name from user object ──────────────────────────────────
  const getMemberName = () => {
    if (currentUser) {
      return currentUser.name || currentUser.member_name || "Member";
    }
    return "Member";
  };

  // ─── Get member avatar ──────────────────────────────────────────────────
  const getMemberAvatar = () => {
    if (currentUser?.profile_pic) {
      return currentUser.profile_pic;
    }
    if (currentUser?.member_profilepic) {
      return currentUser.member_profilepic;
    }
    return null;
  };

  // ─── Get member initials ───────────────────────────────────────────────
  const getInitials = () => {
    const name = getMemberName();
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  // ─── Render Auth Buttons ───────────────────────────────────────────────
  const renderAuthButtons = () => {
    if (isMemberLoggedIn) {
      return (
        <div className="member-profile-btn" ref={memberMenuRef}>
          <button
            className="member-avatar-btn"
            onClick={() => setIsMemberMenuOpen(!isMemberMenuOpen)}
            aria-label="Member menu"
          >
            {getMemberAvatar() ? (
              <img
                src={getMemberAvatar()}
                alt={getMemberName()}
                className="member-avatar-img"
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "flex";
                }}
              />
            ) : null}
            <span
              className="member-avatar-fallback"
              style={{ display: getMemberAvatar() ? "none" : "flex" }}
            >
              {getInitials()}
            </span>
            <span className="member-name">{getMemberName()}</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              className={`member-chevron ${isMemberMenuOpen ? "open" : ""}`}
            >
              <path
                d="M2 4l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Member Dropdown Menu */}
          {isMemberMenuOpen && (
            <div className="member-dropdown-menu">
              <div className="member-dropdown-header">
                <div className="member-dropdown-avatar">
                  {getMemberAvatar() ? (
                    <img
                      src={getMemberAvatar()}
                      alt={getMemberName()}
                      onError={(e) => {
                        e.target.style.display = "none";
                        e.target.nextSibling.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <span
                    className="member-dropdown-avatar-fallback"
                    style={{ display: getMemberAvatar() ? "none" : "flex" }}
                  >
                    {getInitials()}
                  </span>
                </div>
                <div className="member-dropdown-info">
                  <div className="member-dropdown-name">{getMemberName()}</div>
                  <div className="member-dropdown-email">
                    {currentUser?.email || currentUser?.member_email || ""}
                  </div>
                </div>
              </div>

              <div className="member-dropdown-divider" />

              {MEMBER_MENU_ITEMS.map((item, index) => (
                <button
                  key={index}
                  className="member-dropdown-item"
                  onClick={() => handleMemberMenuItemClick(item)}
                >
                  <span className="member-dropdown-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="kubaa-auth-buttons">
        <Link to="/member/login" className="kubaa-btn-outline">
          Login
        </Link>
        <Link to="/member/register" className="kubaa-btn-primary">
          Become a Member
        </Link>
      </div>
    );
  };

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 900,
          background: scrolled
            ? "rgba(255,255,255,0.96)"
            : "rgba(255,255,255,0.80)",
          backdropFilter: "blur(18px) saturate(150%)",
          WebkitBackdropFilter: "blur(18px) saturate(150%)",
          borderBottom: `1px solid ${
            scrolled ? "rgba(15,42,30,0.10)" : "transparent"
          }`,
          transition: "all 0.3s ease",
          boxShadow: scrolled ? "0 2px 12px rgba(15,42,30,0.06)" : "none",
        }}
      >
        <div className="container" style={S.bar}>
          <Link to="/" style={S.logoLink}>
            <img
              src={logo}
              alt="KUBAA"
              style={S.logoImg}
              onError={(e) => {
                e.currentTarget.style.display = "none";
                e.currentTarget.nextSibling.style.display = "block";
              }}
            />
            <span
              style={{
                display: "none",
                fontFamily: "'Ubuntu Sans',sans-serif",
                fontWeight: 800,
                fontSize: 20,
                color: "#0f1f17",
              }}
            >
              KUBAA
            </span>
          </Link>

          <nav className="kubaa-desktop-nav" style={S.nav}>
            {NAV_ITEMS.map((item) => {
              if (item.dropdown) {
                const isOpen = openDropdown === item.label;
                return (
                  <div
                    key={item.label}
                    style={{ position: "relative" }}
                    onMouseEnter={() => setOpenDropdown(item.label)}
                    onMouseLeave={() => setOpenDropdown(null)}
                  >
                    <span
                      className={`kubaa-nav-link${
                        isOpen || isNavItemActive(item) ? " active" : ""
                      }`}
                    >
                      {item.label}
                      <svg
                        width="10"
                        height="6"
                        viewBox="0 0 10 6"
                        fill="none"
                        style={{
                          transition: "transform 0.2s",
                          transform: isOpen ? "rotate(180deg)" : "none",
                          flexShrink: 0,
                        }}
                      >
                        <path
                          d="M1 1L5 5L9 1"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                    <div
                      className="kubaa-dropdown"
                      style={{
                        ...S.dropdown,
                        opacity: isOpen ? 1 : 0,
                        pointerEvents: isOpen ? "auto" : "none",
                        transform: isOpen ? "translateY(0)" : "translateY(8px)",
                      }}
                    >
                      {item.dropdown.map((sub) => (
                        <Link
                          key={sub.label}
                          to={sub.href}
                          className={`kubaa-dropdown-link${
                            isPathActive(sub.href, location.pathname, true)
                              ? " active"
                              : ""
                          }`}
                          onClick={() => setOpenDropdown(null)}
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={item.label}
                  to={item.href}
                  className={`kubaa-nav-link${
                    isNavItemActive(item) ? " active" : ""
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Auth Buttons / Member Profile */}
          {renderAuthButtons()}

          <div style={S.right}>
            <button
              className="kubaa-hamburger"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <div className={`kubaa-mobile-menu${mobileOpen ? " open" : ""}`}>
        <div style={S.mobileHead}>
          <img
            src={logo}
            alt="KUBAA"
            style={{ height: 32 }}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <button onClick={() => setMobileOpen(false)} style={S.closeBtn}>
            ✕
          </button>
        </div>

        {NAV_ITEMS.map((item) => {
          const isExp = mobileExpanded[item.label];
          if (item.dropdown) {
            return (
              <div key={item.label}>
                <div
                  className={`kubaa-mobile-nav-link${
                    isNavItemActive(item) ? " active" : ""
                  }`}
                  onClick={() =>
                    setMobileExpanded((p) => ({
                      ...p,
                      [item.label]: !p[item.label],
                    }))
                  }
                >
                  <span>{item.label}</span>
                  <span
                    style={{
                      transform: isExp ? "rotate(180deg)" : "none",
                      display: "inline-block",
                      transition: "transform 0.2s",
                      fontSize: 12,
                    }}
                  >
                    ▾
                  </span>
                </div>
                {isExp && (
                  <div style={S.mobileSubmenu}>
                    {item.dropdown.map((sub) => (
                      <Link
                        key={sub.label}
                        to={sub.href}
                        style={{
                          ...S.mobileSubLink,
                          ...(isPathActive(sub.href, location.pathname, true)
                            ? { color: "#b45f06", fontWeight: 600 }
                            : {}),
                        }}
                        onClick={() => setMobileOpen(false)}
                      >
                        <span style={{ color: "#b45f06", fontSize: 10 }}>›</span>{" "}
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          }
          return (
            <Link
              key={item.label}
              to={item.href}
              className={`kubaa-mobile-nav-link${
                isNavItemActive(item) ? " active" : ""
              }`}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}

        {/* Mobile Auth Actions */}
        <div style={S.mobileAuth}>
          {isMemberLoggedIn ? (
            <>
              <div style={S.mobileUserInfo}>
                <span style={S.mobileUserName}>{getMemberName()}</span>
              </div>
              {MEMBER_MENU_ITEMS.map((item, index) => (
                <button
                  key={index}
                  style={S.mobileMenuItem}
                  onClick={() => {
                    setMobileOpen(false);
                    if (item.action === "logout") {
                      handleLogout();
                    } else {
                      navigate(item.href);
                    }
                  }}
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              ))}
            </>
          ) : (
            <>
              <Link
                to="/member/login"
                className="kubaa-btn-outline"
                style={{ justifyContent: "center" }}
                onClick={() => setMobileOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/member/register"
                className="kubaa-btn-primary"
                style={{ justifyContent: "center" }}
                onClick={() => setMobileOpen(false)}
              >
                Become a Member
              </Link>
            </>
          )}
        </div>
      </div>

      <style>{`
        .container {
          width: 100%;
          max-width: 1280px;
          margin: 0 auto;
          padding: 0 clamp(20px, 5vw, 64px);
        }
        .kubaa-nav-link {
          font-family: 'Ubuntu Sans', sans-serif;
          font-size: 14px;
          font-weight: 500;
          color: #475a52;
          padding: 8px 13px;
          border-radius: 10px;
          transition: color 0.2s, background 0.2s;
          white-space: nowrap;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          position: relative;
          text-decoration: none;
          user-select: none;
        }
        .kubaa-nav-link:hover,
        .kubaa-nav-link.active {
          color: #b45f06;
        }
        .kubaa-nav-link.active::after {
          content: "";
          position: absolute;
          bottom: 2px;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 2px;
          background: #b45f06;
          border-radius: 2px;
        }
        .kubaa-dropdown {
          transition: opacity 0.18s ease, transform 0.18s ease;
        }
        .kubaa-dropdown-link {
          display: block;
          padding: 9px 14px;
          font-size: 13.5px;
          font-family: 'Ubuntu Sans', sans-serif;
          color: #475a52;
          border-radius: 8px;
          text-decoration: none;
          transition: color 0.15s, background 0.15s;
          white-space: nowrap;
        }
        .kubaa-dropdown-link:hover {
          color: #b45f06;
          background: rgba(180, 95, 6, 0.07);
        }
        .kubaa-dropdown-link.active {
          color: #b45f06;
          background: rgba(180, 95, 6, 0.09);
          font-weight: 600;
        }
        .kubaa-btn-primary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: clamp(10px, 1.2vw, 12px) clamp(18px, 2vw, 26px);
          background: #b45f06;
          color: #ffffff;
          font-family: 'Ubuntu Sans', sans-serif;
          font-weight: 600;
          font-size: clamp(12px, 1.1vw, 13.5px);
          border-radius: 10px;
          transition: all 0.2s ease;
          letter-spacing: 0.2px;
          min-height: 42px;
          white-space: nowrap;
          box-shadow: 0 2px 6px rgba(180, 95, 6, 0.20);
          text-decoration: none;
          cursor: pointer;
          border: none;
        }
        .kubaa-btn-primary:hover {
          background: #8e4a05;
          transform: translateY(-1px);
          box-shadow: 0 6px 14px rgba(180, 95, 6, 0.28);
        }
        .kubaa-btn-outline {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: clamp(10px, 1.2vw, 12px) clamp(18px, 2vw, 26px);
          background: transparent;
          color: #b45f06;
          font-family: 'Ubuntu Sans', sans-serif;
          font-weight: 600;
          font-size: clamp(12px, 1.1vw, 13.5px);
          border-radius: 10px;
          border: 1.5px solid #b45f06;
          transition: all 0.2s ease;
          letter-spacing: 0.2px;
          min-height: 42px;
          white-space: nowrap;
          text-decoration: none;
          cursor: pointer;
        }
        .kubaa-btn-outline:hover {
          background: rgba(180, 95, 6, 0.08);
          transform: translateY(-1px);
          box-shadow: 0 6px 14px rgba(180, 95, 6, 0.15);
        }

        /* ─── Member Profile Button ────────────────────────────────────── */
        .member-profile-btn {
          position: relative;
          margin-left: 16px;
        }

        .member-avatar-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 4px 12px 4px 4px;
          background: transparent;
          border: 1px solid rgba(15, 42, 30, 0.08);
          border-radius: 100px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-family: 'Ubuntu Sans', sans-serif;
          min-height: 40px;
        }

        .member-avatar-btn:hover {
          border-color: #b45f06;
          background: rgba(180, 95, 6, 0.05);
        }

        .member-avatar-img {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid #b45f06;
        }

        .member-avatar-fallback {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #b45f06;
          color: #ffffff;
          font-weight: 700;
          font-size: 14px;
          border: 2px solid #b45f06;
          flex-shrink: 0;
        }

        .member-name {
          font-size: 13px;
          font-weight: 600;
          color: #0f1f17;
          max-width: 100px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .member-chevron {
          color: #475a52;
          transition: transform 0.2s ease;
          flex-shrink: 0;
        }

        .member-chevron.open {
          transform: rotate(180deg);
        }

        /* ─── Member Dropdown Menu ──────────────────────────────────────── */
        .member-dropdown-menu {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          min-width: 280px;
          background: #ffffff;
          border: 1px solid rgba(15, 42, 30, 0.08);
          border-radius: 14px;
          box-shadow: 0 12px 40px rgba(15, 42, 30, 0.12);
          padding: 8px;
          animation: fadeDown 0.2s ease;
          z-index: 1000;
        }

        @keyframes fadeDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .member-dropdown-header {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 12px 8px;
        }

        .member-dropdown-avatar {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          flex-shrink: 0;
          overflow: hidden;
        }

        .member-dropdown-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .member-dropdown-avatar-fallback {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #b45f06;
          color: #ffffff;
          font-weight: 700;
          font-size: 18px;
        }

        .member-dropdown-info {
          flex: 1;
          min-width: 0;
        }

        .member-dropdown-name {
          font-size: 14px;
          font-weight: 700;
          color: #0f1f17;
        }

        .member-dropdown-email {
          font-size: 12px;
          color: #7a8a82;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .member-dropdown-divider {
          height: 1px;
          background: rgba(15, 42, 30, 0.08);
          margin: 4px 0;
        }

        .member-dropdown-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 10px 12px;
          border: none;
          background: transparent;
          border-radius: 10px;
          cursor: pointer;
          font-family: 'Ubuntu Sans', sans-serif;
          font-size: 13.5px;
          color: #475a52;
          transition: all 0.15s ease;
          text-align: left;
        }

        .member-dropdown-item:hover {
          background: rgba(180, 95, 6, 0.07);
          color: #b45f06;
        }

        .member-dropdown-item:last-child {
          color: #dc3545;
        }

        .member-dropdown-item:last-child:hover {
          background: rgba(220, 53, 69, 0.08);
          color: #dc3545;
        }

        .member-dropdown-icon {
          font-size: 16px;
          width: 20px;
          text-align: center;
          flex-shrink: 0;
        }

        .kubaa-hamburger {
          display: none;
          flex-direction: column;
          gap: 5px;
          width: 44px;
          height: 44px;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #eef4f0;
          border: 1px solid rgba(15, 42, 30, 0.08);
          cursor: pointer;
        }
        .kubaa-hamburger span {
          width: 20px;
          height: 1.5px;
          background: #0f1f17;
          border-radius: 2px;
          display: block;
          transition: all 0.3s;
        }
        .kubaa-mobile-menu {
          position: fixed;
          inset: 0;
          background: #ffffff;
          z-index: 999;
          display: flex;
          flex-direction: column;
          padding: 24px;
          transform: translateX(100%);
          transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          overflow-y: auto;
        }
        .kubaa-mobile-menu.open {
          transform: translateX(0);
        }
        .kubaa-mobile-nav-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 0;
          border-bottom: 1px solid rgba(15, 42, 30, 0.08);
          font-family: 'Ubuntu Sans', sans-serif;
          font-size: 16px;
          font-weight: 600;
          color: #0f1f17;
          cursor: pointer;
          text-decoration: none;
          transition: color 0.2s;
        }
        .kubaa-mobile-nav-link:hover {
          color: #b45f06;
        }
        .kubaa-mobile-nav-link.active {
          color: #b45f06;
        }

        .kubaa-auth-buttons {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }

        /* ─── Mobile Member Menu ────────────────────────────────────────── */
        .mobile-user-info {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 0;
          border-bottom: 1px solid rgba(15, 42, 30, 0.08);
          margin-bottom: 8px;
        }

        .mobile-user-name {
          font-size: 16px;
          font-weight: 700;
          color: #0f1f17;
        }

        .mobile-menu-item {
          display: flex;
          align-items: center;
          gap: 12px;
          width: 100%;
          padding: 14px 0;
          border: none;
          background: transparent;
          border-bottom: 1px solid rgba(15, 42, 30, 0.04);
          font-family: 'Ubuntu Sans', sans-serif;
          font-size: 15px;
          font-weight: 500;
          color: #475a52;
          cursor: pointer;
          transition: color 0.15s;
          text-align: left;
        }

        .mobile-menu-item:hover {
          color: #b45f06;
        }

        .mobile-menu-item:last-child {
          color: #dc3545;
          border-bottom: none;
        }

        @media (max-width: 1024px) {
          .kubaa-desktop-nav {
            display: none !important;
          }
          .kubaa-hamburger {
            display: flex !important;
          }
          .kubaa-auth-buttons {
            display: none !important;
          }
          .member-profile-btn {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}

const S = {
  bar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: "clamp(64px, 7vw, 72px)",
    gap: 16,
  },
  logoLink: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    textDecoration: "none",
  },
  logoImg: {
    height: "60px",
    width: "auto",
    objectFit: "contain",
    display: "block",
    filter: "brightness(1.05) contrast(1.05)",
  },
  nav: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    flex: 1,
    justifyContent: "center",
  },
  dropdown: {
    position: "absolute",
    top: "100%",
    left: 0,
    minWidth: 220,
    background: "#fff",
    border: "1px solid rgba(15,42,30,0.08)",
    borderRadius: 14,
    padding: "8px 8px 8px",
    paddingTop: 10,
    boxShadow: "0 12px 32px rgba(15,42,30,0.09)",
    zIndex: 200,
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    flexShrink: 0,
  },
  mobileHead: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 32,
  },
  closeBtn: {
    color: "#0f1f17",
    fontSize: 18,
    width: 44,
    height: 44,
    borderRadius: 10,
    background: "#eef4f0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    border: "none",
  },
  mobileSubmenu: {
    paddingLeft: 16,
    paddingBottom: 8,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  mobileSubLink: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "10px 8px",
    color: "#475a52",
    fontSize: 14,
    fontFamily: "'Ubuntu Sans', sans-serif",
    borderRadius: 8,
    textDecoration: "none",
    transition: "color 0.15s",
  },
  mobileAuth: {
    marginTop: 24,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  mobileUserInfo: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 0",
    borderBottom: "1px solid rgba(15,42,30,0.08)",
    marginBottom: 8,
  },
  mobileUserName: {
    fontSize: 16,
    fontWeight: 700,
    color: "#0f1f17",
  },
  mobileMenuItem: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    padding: "14px 0",
    border: "none",
    background: "transparent",
    borderBottom: "1px solid rgba(15,42,30,0.04)",
    fontFamily: "'Ubuntu Sans', sans-serif",
    fontSize: 15,
    fontWeight: 500,
    color: "#475a52",
    cursor: "pointer",
    transition: "color 0.15s",
    textAlign: "left",
  },
};