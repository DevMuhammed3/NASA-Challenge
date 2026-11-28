"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Crosshair,
  Globe2,
  MapPin,
  MousePointerClick,
  Radio,
  Satellite,
  ShieldAlert,
} from "lucide-react";
import type LType from "leaflet";
import { GaiaLogo } from "@/components/GaiaLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  PLATFORM_LOCATIONS,
  isWithinUsdaSoilSurveyCoverage,
  type PlatformLocation,
} from "@/lib/config/location";

interface LocationPickerProps {
  onSelect: (location: PlatformLocation) => void;
}

interface SelectedPoint {
  lat: number;
  lon: number;
}

function formatCoordinate(value: number, axis: "lat" | "lon"): string {
  const direction =
    axis === "lat" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(4)}°${direction}`;
}

export function LocationPicker({ onSelect }: LocationPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const markerRef = useRef<LType.Marker | null>(null);
  const landCircleRef = useRef<LType.Circle | null>(null);

  const [mapReady, setMapReady] = useState<boolean>(false);
  const [selectedPoint, setSelectedPoint] = useState<SelectedPoint | null>(
    null
  );
  const [selectedPreset, setSelectedPreset] =
    useState<PlatformLocation | null>(null);
  const [landName, setLandName] = useState<string>("");
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Initialize the interactive map once.
  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return;
      const L = (await import("leaflet")).default;
      if (!isMounted || !mapContainerRef.current) return;

      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: [27, 20],
        zoom: 3,
        minZoom: 2,
        worldCopyJump: true,
        zoomControl: true,
        attributionControl: false,
      });

      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 18 }
      ).addTo(map);

      // Demo sites as quick shortcuts on the map.
      PLATFORM_LOCATIONS.forEach((preset) => {
        const presetIcon = L.divIcon({
          className: "gaia-preset-marker",
          html: `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
            <span style="font-size:20px;line-height:1;">${preset.flag}</span>
            <span style="white-space:nowrap;background:#FFFFFF;border:1px solid #E2E6DA;border-radius:6px;padding:1px 5px;font:600 10px/1.4 ui-monospace,monospace;color:#28301C;box-shadow:0 1px 4px rgba(40,48,28,0.2);">${preset.shortLabel}</span>
          </div>`,
          iconSize: [120, 44],
          iconAnchor: [60, 44],
        });

        L.marker([preset.latitude, preset.longitude], {
          icon: presetIcon,
          title: preset.name,
        })
          .addTo(map)
          .on("click", () => {
            setSelectedPreset(preset);
            setSelectedPoint({ lat: preset.latitude, lon: preset.longitude });
            setLandName(preset.name);
            setLocationError(null);
            map.flyTo([preset.latitude, preset.longitude], 10, {
              duration: 0.9,
            });
          });
      });

      map.on("click", (event: LType.LeafletMouseEvent) => {
        const { lat, lng } = event.latlng;
        setSelectedPreset(null);
        setSelectedPoint({
          lat: Number(lat.toFixed(5)),
          lon: Number(lng.toFixed(5)),
        });
        setLandName((current) =>
          !current.trim() ||
          PLATFORM_LOCATIONS.some((preset) => preset.name === current)
            ? "My Farm"
            : current
        );
        setLocationError(null);
        map.flyTo([lat, lng], Math.max(map.getZoom(), 11), {
          duration: 0.7,
        });
      });

      mapRef.current = map;
      setMapReady(true);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markerRef.current = null;
      landCircleRef.current = null;
    };
  }, []);

  // Keep the land pin and approximate field circle in sync with the selection.
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || !mapReady) return;

    if (!selectedPoint) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      if (landCircleRef.current) {
        landCircleRef.current.remove();
        landCircleRef.current = null;
      }
      return;
    }

    const position: [number, number] = [selectedPoint.lat, selectedPoint.lon];

    if (!markerRef.current) {
      markerRef.current = L.marker(position, {
        draggable: true,
        icon: L.divIcon({
          className: "gaia-land-marker",
          html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;background:#41644A;border:3px solid #FFFFFF;box-shadow:0 2px 10px rgba(40,48,28,0.45);"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg></div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 34],
        }),
      }).addTo(map);

      markerRef.current.on("dragend", () => {
        const latLng = markerRef.current?.getLatLng();
        if (!latLng) return;
        setSelectedPreset(null);
        setSelectedPoint({
          lat: Number(latLng.lat.toFixed(5)),
          lon: Number(latLng.lng.toFixed(5)),
        });
        setLandName((current) =>
          PLATFORM_LOCATIONS.some((preset) => preset.name === current)
            ? "My Farm"
            : current
        );
      });
    } else {
      markerRef.current.setLatLng(position);
    }

    if (!landCircleRef.current) {
      landCircleRef.current = L.circle(position, {
        radius: 250,
        color: "#D6C99A",
        weight: 2,
        dashArray: "5 5",
        fillColor: "#41644A",
        fillOpacity: 0.18,
      }).addTo(map);
    } else {
      landCircleRef.current.setLatLng(position);
    }
  }, [selectedPoint, mapReady]);

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    if (!navigator.geolocation) {
      setLocationError("This browser does not support location access.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lon = Number(position.coords.longitude.toFixed(5));
        setSelectedPreset(null);
        setSelectedPoint({ lat, lon });
        setLandName((current) => current || "My Farm");
        setIsLocating(false);
        mapRef.current?.flyTo([lat, lon], 13, { duration: 0.9 });
      },
      () => {
        setIsLocating(false);
        setLocationError(
          "Could not read your location. Tap the map instead."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleConfirm = () => {
    if (!selectedPoint) return;

    const hasUsdaSoilSurvey = isWithinUsdaSoilSurveyCoverage(
      selectedPoint.lat,
      selectedPoint.lon
    );
    const trimmedName = landName.trim();
    const fallbackName = `My Farm (${formatCoordinate(
      selectedPoint.lat,
      "lat"
    )}, ${formatCoordinate(selectedPoint.lon, "lon")})`;
    const displayName = trimmedName || selectedPreset?.name || fallbackName;

    const location: PlatformLocation = selectedPreset
      ? {
          ...selectedPreset,
          name: displayName,
          shortLabel:
            trimmedName && trimmedName !== selectedPreset.name
              ? trimmedName
              : selectedPreset.shortLabel,
        }
      : {
          id: "custom",
          name: displayName,
          shortLabel: displayName,
          flag: "📍",
          region: "Land selected on the map",
          country: hasUsdaSoilSurvey ? "United States" : "Unknown",
          latitude: selectedPoint.lat,
          longitude: selectedPoint.lon,
          elevationMeters: 0,
          climateZone: "Site-specific climate (NASA POWER grid cell)",
          usdaHardinessZone: "Local frost records required",
          isFixed: false,
          hasUsdaSoilSurvey,
          description:
            "Land selected interactively on the map. Field boundaries and on-farm sensors will be connected in a later version.",
        };

    onSelect(location);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F5F3E9] text-[#28301C] font-sans flex flex-col">
      <div className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-[#41644A]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-[#D6C99A]/25 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <GaiaLogo size={44} />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-lg font-black tracking-tight">
                GAIA
              </span>
              <Badge
                variant="outline"
                className="border-[#41644A]/40 bg-[#EEF0E6] text-[#243B2A] font-mono text-[9px] font-bold"
              >
                MVP
              </Badge>
            </div>
            <p className="text-[11px] font-medium text-[#687365] leading-tight">
              Earth Intelligence &amp; Crop Advisor
            </p>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-[11px] font-mono font-semibold text-[#687365] sm:flex">
          <Globe2 className="size-3.5 text-[#41644A]" />
          Step 1 · Locate your land
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-4 px-4 pb-8 pt-2 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Interactive satellite map */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-2xl border border-[#E2E6DA] bg-[#FFFFFF] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6DA] px-4 py-3">
            <div>
              <h1 className="text-base font-bold text-[#28301C] sm:text-lg">
                Find your farm on the map
              </h1>
              <p className="text-[11px] text-[#687365]">
                Tap your land to drop a pin, or drag the pin to adjust it.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="border-[#41644A]/40 bg-[#EEF0E6] text-[#243B2A] font-mono text-[10px]"
              >
                <Satellite className="mr-1 size-3 text-[#41644A]" />
                Esri satellite
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="h-8 text-[11px]"
              >
                <Crosshair
                  data-icon="inline-start"
                  className={`size-3.5 ${isLocating ? "animate-spin" : ""}`}
                />
                {isLocating ? "Locating..." : "Use my location"}
              </Button>
            </div>
          </div>

          <div className="relative flex-1">
            <div ref={mapContainerRef} className="h-full min-h-[360px] w-full" />

            <div className="pointer-events-none absolute left-3 top-3 z-[500] max-w-[240px] rounded-xl border border-[#E2E6DA] bg-[#FFFFFF]/95 px-3 py-2 text-[11px] leading-snug text-[#28301C] shadow-md backdrop-blur-sm">
              <div className="flex items-center gap-1.5 font-bold">
                <MousePointerClick className="size-3.5 text-[#41644A]" />
                Tap anywhere on your land
              </div>
              <p className="mt-0.5 text-[#687365]">
                The dashed circle is a demo field footprint. Real boundaries and
                sensors come later.
              </p>
            </div>

            <div className="pointer-events-none absolute bottom-2 right-2 z-[500] rounded bg-[#28301C]/70 px-1.5 py-0.5 text-[9px] font-mono text-white">
              Imagery © Esri · NASA POWER
            </div>
          </div>
        </section>

        {/* Selection panel */}
        <aside className="flex flex-col gap-3">
          <div className="rounded-2xl border border-[#E2E6DA] bg-[#FFFFFF] p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-[#EEF0E6] text-[#41644A]">
                <MapPin className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#28301C]">
                  Your selected land
                </h2>
                <p className="text-[10px] text-[#687365]">
                  {selectedPoint
                    ? "Ready to load NASA data for this point."
                    : "No point selected yet."}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#E2E6DA] bg-[#EEF0E6]/50 p-3 font-mono text-[11px]">
              {selectedPoint ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#687365]">Latitude</span>
                    <span className="font-bold">
                      {formatCoordinate(selectedPoint.lat, "lat")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#687365]">Longitude</span>
                    <span className="font-bold">
                      {formatCoordinate(selectedPoint.lon, "lon")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#687365]">Demo field radius</span>
                    <span className="font-bold">250 m</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[#687365]">
                  <Crosshair className="size-3.5 text-[#41644A]" />
                  Tap the map to place your farm pin.
                </div>
              )}
            </div>

            <label className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-[#687365]">
              Farm / land name
            </label>
            <input
              type="text"
              value={landName}
              onChange={(event) => setLandName(event.target.value)}
              placeholder="e.g. North field, Home farm"
              className="mt-1 w-full rounded-xl border border-[#E2E6DA] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#28301C] outline-none focus:border-[#41644A]"
            />

            <Button
              onClick={handleConfirm}
              disabled={!selectedPoint}
              className="mt-3 w-full bg-[#41644A] font-bold text-white hover:bg-[#34503B] disabled:opacity-50"
            >
              <CheckCircle2 data-icon="inline-start" className="size-4" />
              This is my land — continue
            </Button>

            {locationError && (
              <p className="mt-2 text-[10px] font-semibold text-rose-700">
                {locationError}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#E2E6DA] bg-[#FFFFFF] p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Radio className="size-3.5 text-[#41644A]" />
              <h3 className="text-xs font-bold text-[#28301C]">
                Demo sites (optional)
              </h3>
            </div>
            <p className="mt-0.5 text-[10px] text-[#687365]">
              Jump to one of the three prepared demo locations.
            </p>
            <div className="mt-2 space-y-1.5">
              {PLATFORM_LOCATIONS.map((preset) => {
                const isActive = selectedPreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(preset);
                      setSelectedPoint({
                        lat: preset.latitude,
                        lon: preset.longitude,
                      });
                      setLandName(preset.name);
                      setLocationError(null);
                      mapRef.current?.flyTo(
                        [preset.latitude, preset.longitude],
                        10,
                        { duration: 0.9 }
                      );
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] transition-colors ${
                      isActive
                        ? "border-[#41644A] bg-[#EEF0E6]"
                        : "border-[#E2E6DA] bg-[#FFFFFF] hover:border-[#41644A] hover:bg-[#EEF0E6]/50"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="text-base" aria-hidden="true">
                        {preset.flag}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-[#28301C]">
                          {preset.shortLabel}
                        </span>
                        <span className="block font-mono text-[9px] text-[#687365]">
                          {formatCoordinate(preset.latitude, "lat")},{" "}
                          {formatCoordinate(preset.longitude, "lon")}
                        </span>
                      </span>
                    </span>
                    <ArrowRight
                      className={`size-3.5 shrink-0 ${
                        isActive ? "text-[#41644A]" : "text-[#687365]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-900">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
            <p>
              <strong className="font-bold">Demo data note:</strong> this pin is
              the stand-in for the farmer&apos;s land. Boundary mapping and
              on-farm sensors are planned for a later version — today GAIA uses
              NASA POWER data for the selected point. USDA soil and price data
              remain US/Arizona references outside the US.
            </p>
          </div>
        </aside>
      </main>

      <footer className="relative z-10 border-t border-[#E2E6DA] bg-[#FFFFFF]/70 py-3 text-center text-[10px] font-mono text-[#687365] backdrop-blur-sm">
        GAIA · NASA Space Apps Challenge — Giza 2026 · Prototype / proof of
        concept
      </footer>
    </div>
  );
}
