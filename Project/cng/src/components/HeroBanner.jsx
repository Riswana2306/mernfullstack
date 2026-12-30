import React from "react";
import { MapPin, Navigation, Sparkles, Clock } from "lucide-react";
import { useApp } from "../context/AppContext";
import FuelSticker from "./FuelSticker";

export default function HeroBanner({
  stationCount,
  open24x7Count,
  activeBookingsCount,
  locating,
  locationStatus,
  onFindNearest,
  onJumpToBook,
  t,
}) {
  const { fuelRates } = useApp();

  return (
    <section className="hero no-print">
      <div className="hero-grid">
        <div>
          <div className="hero-pill">
            <Sparkles size={13} />
            <span>{t.heroBadge}</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p>{t.heroDesc}</p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn-hero btn-hero-primary"
              onClick={onFindNearest}
              disabled={locating}
            >
              <Navigation size={16} />
              <span>{locating ? t.locating : t.findNearest}</span>
            </button>

            <button
              type="button"
              className="btn-hero btn-hero-ghost"
              onClick={onJumpToBook}
            >
              <Clock size={16} />
              <span>{t.bookHere}</span>
            </button>

            {locationStatus && (
              <span
                style={{
                  fontSize: 12.5,
                  color: "#a7f3d0",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <MapPin size={14} /> {locationStatus}
              </span>
            )}
          </div>
        </div>

        <div className="hero-rates-card">
          <div className="hero-rates-title">
            <span>Chennai Fuel Rates (Ref.)</span>
            <span>INR</span>
          </div>
          <div className="rate-row">
            {Object.values(fuelRates).map((r) => (
              <div className="rate-tile" key={r.key}>
                <div className="rate-sticker-wrap">
                  <FuelSticker fuel={r.key} size="sm" />
                </div>
                <div className="val">₹{r.price.toFixed(2)}</div>
                <div className="unit">per {r.unit}</div>
              </div>
            ))}
          </div>

          <div className="hero-mini-stats">
            <div className="mini-stat">
              <strong>{stationCount}</strong>
              <span>CNG Stations</span>
            </div>
            <div className="mini-stat">
              <strong>{open24x7Count}</strong>
              <span>Open 24×7</span>
            </div>
            <div className="mini-stat">
              <strong>{activeBookingsCount}</strong>
              <span>Active Slots</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
