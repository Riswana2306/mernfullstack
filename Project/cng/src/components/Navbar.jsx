import React, { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Fuel,
  MapPin,
  History,
  Languages,
  LogIn,
  UserPlus,
  LogOut,
  Mail,
  Menu,
  X,
  CalendarCheck,
  ChevronDown,
  User,
  Sun,
  Moon,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Navbar() {
  const {
    activeBookingsCount,
    lang,
    setLang,
    theme,
    toggleTheme,
    t,
    currentUser,
    logoutUser,
    isAdmin,
    emailLogs,
    setOutboxOpen,
  } = useApp();

  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const isAuthenticated = Boolean(currentUser || isAdmin);
  const navItems = isAuthenticated
    ? [
        { to: "/", label: t.tabExplore, icon: MapPin, end: true },
        { to: "/book", label: t.tabBook, icon: Fuel },
        {
          to: "/bookings",
          label: t.tabBookings,
          icon: CalendarCheck,
          badge: activeBookingsCount > 0 ? activeBookingsCount : null,
        },
        { to: "/history", label: t.tabHistory, icon: History },
      ]
    : [];

  const userInitials = currentUser?.name
    ? currentUser.name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  return (
    <header className={`navbar no-print ${scrolled ? "navbar-scrolled" : ""}`}>
      <div className="navbar-glow-line" aria-hidden="true" />
      <div className="nav-inner">
        {/* Animated Brand Logo */}
        <button
          type="button"
          className="brand"
          onClick={() => {
            navigate("/");
            setMobileOpen(false);
          }}
        >
          <div className="brand-mark">
            <Fuel size={21} color="#06281e" strokeWidth={2.5} />
          </div>
          <div>
            <div className="brand-name">
              Quick<span>Fuel</span> Chennai
            </div>
            <div className="brand-sub">{t.brandSub}</div>
          </div>
        </button>

        {/* Desktop Standard Animated Navigation Links */}
        <nav className="nav-tabs desktop-only" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `nav-tab ${isActive ? "active" : ""} ${item.highlight ? "nav-tab-admin" : ""}`
                }
              >
                <Icon size={15} className="nav-tab-icon" />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="nav-badge">{item.badge}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="nav-right desktop-only">
          {/* Email / OTP Outbox Icon Button */}
          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => setOutboxOpen(true)}
            title="Email, OTP & 1-Hr Reminder Outbox"
            aria-label="Open Email Outbox"
          >
            <Mail size={16} />
            {emailLogs.length > 0 && (
              <span className="icon-btn-dot">{Math.min(emailLogs.length, 99)}</span>
            )}
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            className="nav-icon-btn"
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            className="lang-toggle"
            onClick={() => setLang(lang === "en" ? "ta" : "en")}
            title="Switch Language (English / Tamil)"
          >
            <Languages size={14} />
            <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
          </button>

          {/* Auth Buttons or User Profile Dropdown */}
          {currentUser ? (
            <div className="user-menu-wrap" ref={userMenuRef}>
              <button
                type="button"
                className="user-chip-btn"
                onClick={() => setUserMenuOpen((v) => !v)}
              >
                <span className="user-avatar">{userInitials}</span>
                <span className="user-chip-name">{currentUser.name.split(" ")[0]}</span>
                <ChevronDown size={14} className={userMenuOpen ? "rot-180" : ""} />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown">
                  <div className="user-dropdown-head">
                    <strong>{currentUser.name}</strong>
                    <span>{currentUser.email}</span>
                  </div>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      navigate("/profile");
                      setUserMenuOpen(false);
                    }}
                  >
                    <User size={14} /> My Details / Profile
                  </button>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      navigate("/bookings");
                      setUserMenuOpen(false);
                    }}
                  >
                    <CalendarCheck size={14} /> My Bookings
                  </button>
                  <button
                    type="button"
                    className="user-dropdown-item"
                    onClick={() => {
                      navigate("/history");
                      setUserMenuOpen(false);
                    }}
                  >
                    <History size={14} /> Full History
                  </button>
                  <div className="user-dropdown-divider" />
                  <button
                    type="button"
                    className="user-dropdown-item danger"
                    onClick={() => {
                      logoutUser();
                      setUserMenuOpen(false);
                      navigate("/login");
                    }}
                  >
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-btn-group">
              <NavLink to="/login" className="nav-auth-btn login">
                <LogIn size={14} />
                <span>{t.tabLogin}</span>
              </NavLink>
              <NavLink to="/register" className="nav-auth-btn register">
                <UserPlus size={14} />
                <span>{t.tabRegister}</span>
              </NavLink>
            </div>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="mobile-only nav-mobile-actions">
          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => setOutboxOpen(true)}
            aria-label="Open Email Outbox"
          >
            <Mail size={16} />
            {emailLogs.length > 0 && (
              <span className="icon-btn-dot">{Math.min(emailLogs.length, 99)}</span>
            )}
          </button>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down Animated Drawer */}
      <div className={`mobile-drawer ${mobileOpen ? "open" : ""}`}>
        <div className="mobile-drawer-inner">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `mobile-nav-link ${isActive ? "active" : ""}`
                }
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="nav-badge" style={{ marginLeft: "auto" }}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

          <div className="mobile-drawer-footer">
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === "dark" ? "Light" : "Dark"}</span>
            </button>

            <button
              type="button"
              className="lang-toggle"
              onClick={() => setLang(lang === "en" ? "ta" : "en")}
            >
              <Languages size={14} />
              <span>{lang === "en" ? "தமிழ்" : "English"}</span>
            </button>
          </div>

          {currentUser ? (
            <button
              type="button"
              className="mobile-nav-link danger"
              onClick={() => {
                logoutUser();
                setMobileOpen(false);
                navigate("/login");
              }}
            >
              <LogOut size={17} />
              <span>Logout ({currentUser.name})</span>
            </button>
          ) : (
            <div className="mobile-auth-row">
              <NavLink
                to="/login"
                className="nav-auth-btn login"
                onClick={() => setMobileOpen(false)}
              >
                <LogIn size={14} /> {t.tabLogin}
              </NavLink>
              <NavLink
                to="/register"
                className="nav-auth-btn register"
                onClick={() => setMobileOpen(false)}
              >
                <UserPlus size={14} /> {t.tabRegister}
              </NavLink>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
