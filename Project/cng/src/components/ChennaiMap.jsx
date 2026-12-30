import React, { useCallback, useEffect, useRef } from "react";
import L from "leaflet";
import { Maximize2 } from "lucide-react";
import { CHENNAI_CENTER } from "../data/stations";

export default function ChennaiMap({
  stations,
  selectedStationId,
  onSelectStation,
  userLocation,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);

  const fitAllStations = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    if (stations.length === 0) {
      map.setView([CHENNAI_CENTER.lat, CHENNAI_CENTER.lng], 11);
      return;
    }
    const pts = stations.map((s) => [s.lat, s.lng]);
    if (userLocation) pts.push([userLocation.lat, userLocation.lng]);
    if (pts.length === 1) {
      map.setView(pts[0], 14);
      return;
    }
    const bounds = L.latLngBounds(pts);
    map.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
  }, [stations, userLocation]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [CHENNAI_CENTER.lat, CHENNAI_CENTER.lng],
      zoom: 11,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 120);
    const onResize = () => map.invalidateSize();
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Refresh markers whenever stations, selection, or userLocation changes
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (userLocation) {
      const userIcon = L.divIcon({
        className: "",
        html: `<div class="qf-user-dot" title="Your location"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      });
      L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
        .bindPopup(
          `<strong>Your Reference Location</strong><br/>${
            userLocation.label || "Chennai"
          }`
        )
        .addTo(layer);
    }

    stations.forEach((s) => {
      const isSelected = s.id === selectedStationId;
      const isTorrent = s.provider === "Torrent Gas";
      const bg = isTorrent ? "#0b6e4f" : "#1a73e8";

      const icon = L.divIcon({
        className: "",
        html: `<div class="qf-marker ${
          isSelected ? "selected" : ""
        }" style="background:${bg}"><span>${isTorrent ? "T" : "A"}</span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 26],
        popupAnchor: [0, -26],
      });

      const marker = L.marker([s.lat, s.lng], { icon });
      marker.on("click", () => onSelectStation(s.id));

      marker.bindPopup(
        `<div style="font-family:inherit;min-width:195px;">
          <div style="font-weight:800;font-size:13px;color:#0f1f38;margin-bottom:2px;">${s.shortName} (${s.pincode})</div>
          <div style="font-size:11.5px;color:#475569;margin-bottom:4px;">${s.zone} · ${s.provider}</div>
          <div style="font-size:11.5px;color:#0b6e4f;font-weight:700;">Queue: ${s.queue} vehicles (~${s.avgWaitMins} min)</div>
          <div style="font-size:11px;color:#64748b;margin-top:3px;">${s.hours} · ${s.dispensers} dispensers</div>
        </div>`
      );

      marker.addTo(layer);
    });
  }, [stations, selectedStationId, userLocation, onSelectStation]);

  // Fit bounds to show ALL matching Chennai stations whenever filter list changes
  useEffect(() => {
    fitAllStations();
  }, [fitAllStations]);

  // Smoothly pan ONLY when user explicitly selects a station
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedStationId) return;
    const selected = stations.find((s) => s.id === selectedStationId);
    if (selected) {
      map.setView([selected.lat, selected.lng], Math.max(map.getZoom(), 12), {
        animate: true,
        duration: 0.4,
      });
    }
  }, [selectedStationId, stations]);

  return (
    <div className="map-shell">
      <div
        ref={containerRef}
        className="leaflet-map-box"
        style={{ height: 375 }}
      />
      <button
        type="button"
        className="btn-sm"
        onClick={fitAllStations}
        style={{
          position: "absolute",
          top: 10,
          right: 10,
          zIndex: 450,
          background: "rgba(255,255,255,0.95)",
          boxShadow: "0 2px 10px rgba(15,31,56,0.18)",
        }}
        title="Fit all visible Chennai CNG stations on map"
      >
        <Maximize2 size={13} />
        <span>Full Chennai ({stations.length})</span>
      </button>
      <div className="map-legend">
        <span className="legend-item">
          <span className="legend-dot" style={{ background: "#0b6e4f" }} />
          Torrent Gas (T)
        </span>
        <span className="legend-item">
          <span className="legend-dot" style={{ background: "#1a73e8" }} />
          THINK Gas / AG&P (A)
        </span>
        <span className="legend-item">
          <span
            className="legend-dot"
            style={{ background: "#facc15", border: "1px solid #854d0e" }}
          />
          Selected
        </span>
      </div>
    </div>
  );
}
