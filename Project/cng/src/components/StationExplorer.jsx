import React, { useState } from "react";
import {
  Search,
  MapPin,
  Clock,
  Star,
  ExternalLink,
  Map as MapIcon,
  CheckCircle2,
  Gauge,
} from "lucide-react";
import { ZONES, PROVIDERS } from "../data/stations";
import { buildGoogleMapsUrl, getWaitBadge } from "../utils/helpers";
import ChennaiMap from "./ChennaiMap";
import FuelSticker from "./FuelSticker";

export default function StationExplorer({
  allStations,
  stations,
  selectedStationId,
  onSelectStation,
  onBookStation,
  search,
  setSearch,
  zoneFilter,
  setZoneFilter,
  providerFilter,
  setProviderFilter,
  only24x7,
  setOnly24x7,
  sortBy,
  setSortBy,
  userLocation,
  t,
}) {
  const [showMap, setShowMap] = useState(true);

  const zoneCounts = allStations.reduce((acc, s) => {
    acc[s.zone] = (acc[s.zone] || 0) + 1;
    return acc;
  }, {});

  return (
    <section className="card explorer-sticky">
      <div className="card-header">
        <h2 className="card-title">
          <MapPin size={20} color="#0b6e4f" />
          <span>{t.stationsTitle}</span>
          <span className="badge badge-green">
            {stations.length} / {allStations.length}
          </span>
        </h2>

        <button
          type="button"
          className="btn-sm"
          onClick={() => setShowMap((v) => !v)}
        >
          <MapIcon size={15} />
          <span>{showMap ? t.hideMap : t.showMap}</span>
        </button>
      </div>

      {/* Search + Sort */}
      <div className="search-row">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
          />
        </div>

        <select
          className="select-inline"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort stations"
        >
          <option value="distance">{t.sortDistance}</option>
          <option value="wait">{t.sortWait}</option>
          <option value="rating">{t.sortRating}</option>
        </select>
      </div>

      {/* Zone Pills with exact counts */}
      <div className="filter-pills">
        {ZONES.map((z) => {
          const count = z === "All" ? allStations.length : zoneCounts[z] || 0;
          return (
            <button
              key={z}
              type="button"
              className={`pill ${zoneFilter === z ? "active" : ""}`}
              onClick={() => setZoneFilter(z)}
            >
              {z} ({count})
            </button>
          );
        })}
      </div>

      {/* Provider + 24x7 */}
      <div className="provider-row">
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {PROVIDERS.map((p) => (
            <button
              key={p}
              type="button"
              className={`pill ${providerFilter === p ? "active" : ""}`}
              onClick={() => setProviderFilter(p)}
            >
              {p === "THINK Gas (AG&P Pratham)" ? "THINK / AG&P" : p}
            </button>
          ))}
        </div>

        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12.5,
            fontWeight: 700,
            color: "#334155",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={only24x7}
            onChange={(e) => setOnly24x7(e.target.checked)}
            style={{ accentColor: "#0b6e4f", width: 15, height: 15 }}
          />
          {t.only24x7}
        </label>
      </div>

      {/* Interactive Chennai Map */}
      {showMap && (
        <ChennaiMap
          stations={stations}
          selectedStationId={selectedStationId}
          onSelectStation={onSelectStation}
          userLocation={userLocation}
        />
      )}

      {/* Station Cards */}
      {stations.length === 0 ? (
        <div className="empty-state">
          No Chennai CNG stations match your filter. Try clearing the search or zone filter.
        </div>
      ) : (
        <div className="station-list">
          {stations.map((s) => {
            const isSelected = s.id === selectedStationId;
            const waitBadge = getWaitBadge(s.avgWaitMins);

            return (
              <div
                key={s.id}
                className={`station-card ${isSelected ? "selected" : ""}`}
                onClick={() => onSelectStation(s.id)}
              >
                <div className="station-top">
                  <div>
                    <h3 className="station-name">{s.name}</h3>
                    <p className="station-address">{s.address}</p>
                  </div>
                  <span className={`badge ${waitBadge.className}`}>
                    {waitBadge.label} · {s.avgWaitMins}m
                  </span>
                </div>

                <div className="station-meta">
                  <span>
                    <MapPin size={13} color="#0b6e4f" />
                    <strong>{s.distanceKm} km</strong>
                  </span>
                  <span>
                    <Star size={13} color="#d97706" fill="#d97706" />
                    <strong>{s.rating}</strong> ({s.reviews})
                  </span>
                  <span>
                    <Clock size={13} color="#475569" />
                    {s.hours}
                  </span>
                  <span>
                    <Gauge size={13} color="#1a73e8" />
                    {s.pressureBar} bar · {s.dispensers} dispensers
                  </span>
                </div>

                <div className="station-tags" style={{ alignItems: "center" }}>
                  <span
                    className={`badge ${
                      s.provider === "Torrent Gas" ? "badge-green" : "badge-blue"
                    }`}
                  >
                    {s.provider}
                  </span>
                  <span className="badge badge-slate">
                    {s.zone} · {s.pincode}
                  </span>
                  <span className="badge badge-slate">
                    Queue: {s.queue} vehicles
                  </span>
                </div>

                {/* Die-cut Fuel Stickers row */}
                <div className="station-stickers-row">
                  {s.fuels.map((f) => (
                    <FuelSticker key={f} fuel={f} size="xs" />
                  ))}
                </div>

                <div className="station-footer">
                  <a
                    href={buildGoogleMapsUrl(s)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink size={13} />
                    <span>{t.directions}</span>
                  </a>

                  <button
                    type="button"
                    className={`btn-sm ${isSelected ? "btn-sm-primary" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onBookStation(s.id);
                    }}
                  >
                    {isSelected && <CheckCircle2 size={14} />}
                    <span>{isSelected ? t.selected : t.bookHere}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
