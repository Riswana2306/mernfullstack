import React, { useId } from "react";

/**
 * Die-cut SVG Stickers for CNG, Petrol, and Diesel.
 * Pure React inline SVG — crisp at any DPI, zero raster images, playful sticker hover!
 */
export default function FuelSticker({
  fuel = "CNG",
  size = "md", // "xs" | "sm" | "md" | "lg"
  showSub = false,
  className = "",
}) {
  const uid = useId().replace(/:/g, "");
  const key = (fuel || "CNG").toUpperCase();

  const dimensions = {
    xs: { width: 58, height: 28, fontSize: 10 },
    sm: { width: 78, height: 36, fontSize: 11.5 },
    md: { width: 98, height: 46, fontSize: 13.5 },
    lg: { width: 116, height: 54, fontSize: 15 },
  };
  const dim = dimensions[size] || dimensions.md;

  if (key === "PETROL") {
    const gradId = `petrolGrad_${uid}`;
    const glossId = `petrolGloss_${uid}`;
    return (
      <span
        className={`fuel-sticker sticker-petrol sticker-${size} ${className}`}
        title="Petrol"
        role="img"
        aria-label="Petrol sticker"
      >
        <svg
          width={dim.width}
          height={dim.height}
          viewBox="0 0 120 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={gradId} x1="8" y1="6" x2="112" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ff9a1f" />
              <stop offset="55%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#dc2626" />
            </linearGradient>
            <linearGradient id={glossId} x1="60" y1="6" x2="60" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Die-cut white outer sticker border */}
          <rect
            x="4"
            y="4"
            width="112"
            height="48"
            rx="16"
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth="4"
          />
          {/* Sticker inner fill */}
          <rect x="8" y="8" width="104" height="40" rx="12.5" fill={`url(#${gradId})`} />
          {/* Glossy highlight */}
          <path d="M16 11H104C106.5 11 108.5 13 108.5 15.5V20C90 25 32 25 11.5 20V15.5C11.5 13 13.5 11 16 11Z" fill={`url(#${glossId})`} />
          {/* White dashed stitch detail */}
          <rect
            x="11"
            y="11"
            width="98"
            height="34"
            rx="10"
            stroke="#fff7ed"
            strokeOpacity="0.42"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          {/* Fuel Drop + Spark Emblem */}
          <circle cx="28" cy="28" r="11" fill="#fff7ed" fillOpacity="0.95" />
          <path
            d="M28 19.5C28 19.5 22.5 26 22.5 29.8C22.5 32.9 24.96 35.3 28 35.3C31.04 35.3 33.5 32.9 33.5 29.8C33.5 26 28 19.5 28 19.5Z"
            fill="#ea580c"
          />
          <path
            d="M26.2 29.6C26.2 31 27.1 32 28.2 32.4"
            stroke="#fed7aa"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Label */}
          <text
            x="45"
            y={showSub ? "28.5" : "33"}
            fill="#ffffff"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            fontWeight="900"
            fontSize="16"
            letterSpacing="0.5"
          >
            PETROL
          </text>
          {showSub && (
            <text
              x="46"
              y="39.5"
              fill="#ffedd5"
              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              fontWeight="700"
              fontSize="7.5"
              letterSpacing="0.8"
            >
              OCTANE 91
            </text>
          )}
          {/* Sticker corner sparkle */}
          <path d="M107 6L108.5 9.5L112 11L108.5 12.5L107 16L105.5 12.5L102 11L105.5 9.5L107 6Z" fill="#fde047" />
        </svg>
      </span>
    );
  }

  if (key === "DIESEL") {
    const gradId = `dieselGrad_${uid}`;
    const glossId = `dieselGloss_${uid}`;
    return (
      <span
        className={`fuel-sticker sticker-diesel sticker-${size} ${className}`}
        title="Diesel"
        role="img"
        aria-label="Diesel sticker"
      >
        <svg
          width={dim.width}
          height={dim.height}
          viewBox="0 0 120 56"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id={gradId} x1="8" y1="6" x2="112" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="45%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
            <linearGradient id={glossId} x1="60" y1="6" x2="60" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Die-cut white border */}
          <rect
            x="4"
            y="4"
            width="112"
            height="48"
            rx="16"
            fill="#ffffff"
            stroke="#ffffff"
            strokeWidth="4"
          />
          <rect x="8" y="8" width="104" height="40" rx="12.5" fill={`url(#${gradId})`} />
          <path d="M16 11H104C106.5 11 108.5 13 108.5 15.5V20C90 25 32 25 11.5 20V15.5C11.5 13 13.5 11 16 11Z" fill={`url(#${glossId})`} />
          <rect
            x="11"
            y="11"
            width="98"
            height="34"
            rx="10"
            stroke="#dbeafe"
            strokeOpacity="0.42"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          {/* Heavy-duty Droplet + Bolt Emblem */}
          <circle cx="28" cy="28" r="11" fill="#eff6ff" fillOpacity="0.96" />
          <path
            d="M28 19.5C28 19.5 22.8 25.8 22.8 29.7C22.8 32.8 25.1 35.2 28 35.2C30.9 35.2 33.2 32.8 33.2 29.7C33.2 25.8 28 19.5 28 19.5Z"
            fill="#1d4ed8"
          />
          <path
            d="M29 24.5L26 29.5H28.3L27.2 33.3L30.4 28.2H28L29 24.5Z"
            fill="#bae6fd"
          />
          <text
            x="45"
            y={showSub ? "28.5" : "33"}
            fill="#ffffff"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            fontWeight="900"
            fontSize="16"
            letterSpacing="0.5"
          >
            DIESEL
          </text>
          {showSub && (
            <text
              x="46"
              y="39.5"
              fill="#dbeafe"
              fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              fontWeight="700"
              fontSize="7.5"
              letterSpacing="0.8"
            >
              BS-VI TURBO
            </text>
          )}
          <path d="M107 6L108.5 9.5L112 11L108.5 12.5L107 16L105.5 12.5L102 11L105.5 9.5L107 6Z" fill="#7dd3fc" />
        </svg>
      </span>
    );
  }

  // Default: CNG Sticker
  const gradId = `cngGrad_${uid}`;
  const glossId = `cngGloss_${uid}`;
  return (
    <span
      className={`fuel-sticker sticker-cng sticker-${size} ${className}`}
      title="CNG — Compressed Natural Gas"
      role="img"
      aria-label="CNG sticker"
    >
      <svg
        width={dim.width}
        height={dim.height}
        viewBox="0 0 120 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="6" x2="112" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="48%" stopColor="#059669" />
            <stop offset="100%" stopColor="#065f46" />
          </linearGradient>
          <linearGradient id={glossId} x1="60" y1="6" x2="60" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Die-cut white border */}
        <rect
          x="4"
          y="4"
          width="112"
          height="48"
          rx="16"
          fill="#ffffff"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <rect x="8" y="8" width="104" height="40" rx="12.5" fill={`url(#${gradId})`} />
        <path d="M16 11H104C106.5 11 108.5 13 108.5 15.5V20C90 25 32 25 11.5 20V15.5C11.5 13 13.5 11 16 11Z" fill={`url(#${glossId})`} />
        <rect
          x="11"
          y="11"
          width="98"
          height="34"
          rx="10"
          stroke="#d1fae5"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        {/* Eco Leaf + Flame Badge */}
        <circle cx="30" cy="28" r="11" fill="#ecfdf5" fillOpacity="0.96" />
        <path
          d="M35.5 21.5C29 21.8 24.5 25.5 24.5 31.2C24.5 32.5 24.9 33.8 25.6 34.7C26.4 33.2 28.1 30.8 31.3 28.8C29.4 31.2 28.4 33 27.9 34.3C29 34.6 30.2 34.6 31.4 34.3C34.9 33.3 36.2 28.6 35.5 21.5Z"
          fill="#059669"
        />
        <circle cx="27.2" cy="24.2" r="1.4" fill="#34d399" />
        <text
          x="48"
          y={showSub ? "28.5" : "33.5"}
          fill="#ffffff"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="900"
          fontSize="19"
          letterSpacing="1.2"
        >
          CNG
        </text>
        {showSub && (
          <text
            x="49"
            y="40"
            fill="#d1fae5"
            fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
            fontWeight="700"
            fontSize="7.5"
            letterSpacing="0.9"
          >
            ECO CLEAN GAS
          </text>
        )}
        <path d="M107 6L108.5 9.5L112 11L108.5 12.5L107 16L105.5 12.5L102 11L105.5 9.5L107 6Z" fill="#a7f3d0" />
      </svg>
    </span>
  );
}
