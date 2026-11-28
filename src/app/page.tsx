"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Compass,
  Sprout,
  TrendingUp,
  Satellite,
  Sparkles,
  Database,
  RefreshCw,
  MapPin,
  AlertCircle,
  AlertTriangle,
  Radio,
  ArrowRight,
  DollarSign,
  Menu,
  X,
  ChevronRight,
  ClipboardList,
} from "lucide-react";
import { GaiaLogo } from "@/components/GaiaLogo";
import { NasaInteractiveMap } from "@/components/NasaInteractiveMap";
import { DashboardMetrics } from "@/components/DashboardMetrics";
import { HistoricalDataSection } from "@/components/HistoricalDataSection";
import { DataSourcesPanel } from "@/components/DataSourcesPanel";
import { AiAdvisorSection } from "@/components/AiAdvisorSection";
import { CropRecommendationsSection } from "@/components/CropRecommendationsSection";
import { FarmEconomicsSection } from "@/components/FarmEconomicsSection";
import { LocationPicker } from "@/components/LocationPicker";
import type { PlatformLocation } from "@/lib/config/location";
import { FarmerDashboardSection } from "@/components/farmer/FarmerDashboardSection";
import type {
  EnvironmentalDataResponse,
  ProviderStatusItem,
} from "@/lib/types/environmental";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

type ActiveTab =
  | "dashboard"
  | "farmer_adss"
  | "crops"
  | "historical"
  | "economics"
  | "advisor"
  | "providers";

interface NavItem {
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Weather & Soil Today",
    icon: Compass,
    description: "Live field weather & moisture",
  },
  {
    id: "farmer_adss",
    label: "My Farm & Fields",
    icon: ClipboardList,
    description: "Plots, soil logs & farm setup",
  },
  {
    id: "crops",
    label: "What to Plant",
    icon: Sprout,
    description: "Best crops for your season & soil",
  },
  {
    id: "economics",
    label: "Crop Profits & Prices",
    icon: DollarSign,
    description: "Expected income & market prices",
  },
  {
    id: "advisor",
    label: "Smart Farm Advisor",
    icon: Sparkles,
    description: "Instant AI advice for your farm",
  },
  {
    id: "historical",
    label: "Weather Trends",
    icon: TrendingUp,
    description: "Past rain & temperature records",
  },
  {
    id: "providers",
    label: "Connected Sensors",
    icon: Database,
    description: "NASA satellite & USDA status",
  },
];

export default function GaiaApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // The user chooses a site every time the platform opens.
  const [selectedLocation, setSelectedLocation] =
    useState<PlatformLocation | null>(null);

  // Data states
  const [telemetry, setTelemetry] = useState<EnvironmentalDataResponse | null>(
    null,
  );
  const [providers, setProviders] = useState<ProviderStatusItem[]>([
    {
      id: "nasa_power",
      name: "NASA POWER",
      category: "Climatology & Soil Moisture",
      status: "Connected",
      message: "Daily Point API initialized.",
      dataProvided: "Climate and soil moisture (10 parameters)",
      lastChecked: new Date().toISOString(),
    },
    {
      id: "nasa_gibs",
      name: "NASA GIBS",
      category: "Satellite Imagery (WMTS)",
      status: "Connected",
      message: "WMTS Tile service active.",
      dataProvided: "MODIS Terra True Color, NDVI (8-Day), Land Cover (Annual)",
      lastChecked: new Date().toISOString(),
    },
    {
      id: "usda_ssurgo",
      name: "USDA NRCS SSURGO / Soil Data Access",
      category: "Soil Survey & Taxonomy",
      status: "Connected",
      message: "Soil Data Access REST service active.",
      dataProvided:
        "Soil series, texture fractions, AWC, Ksat, taxonomic benchmark pH & salinity",
      lastChecked: new Date().toISOString(),
    },
    {
      id: "google_geocoding",
      name: "Google Geocoding",
      category: "Location Resolution",
      status: "Missing",
      message: "API key missing. Selected site coordinates in use.",
      dataProvided: "Location resolution",
      lastChecked: new Date().toISOString(),
    },
    {
      id: "gemini_ai",
      name: "Google Gemini AI (gemini-2.5-flash)",
      category: "AI Environmental Advisor",
      status: "Configured",
      message: "Ready for telemetry synthesis.",
      dataProvided:
        "Environmental conditions, opportunities, risks & recommendations",
      lastChecked: new Date().toISOString(),
    },
    {
      id: "ollama_ai",
      name: "Ollama AI (llama3.3)",
      category: "Alternative AI Advisor",
      status: "Configured",
      message: "Ollama API key configured.",
      dataProvided: "Alternative LLM environmental advisor synthesis",
      lastChecked: new Date().toISOString(),
    },
  ]);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch telemetry from NASA POWER for the selected site
  const fetchTelemetry = useCallback(
    async (location: PlatformLocation, forceRefresh = false) => {
      setIsLoading(true);
      if (forceRefresh) setIsRefreshing(true);
      setErrorMsg(null);

      try {
        const queryParams = new URLSearchParams({
          lat: location.latitude.toString(),
          lon: location.longitude.toString(),
          locationName: location.name,
        });

        if (forceRefresh) {
          queryParams.set("refresh", "true");
        }

        const res = await fetch(`/api/power?${queryParams.toString()}`);
        if (!res.ok) {
          throw new Error(
            `Failed to load NASA POWER telemetry: HTTP ${res.status}`,
          );
        }

        const data: EnvironmentalDataResponse = await res.json();
        setTelemetry(data);
      } catch (err) {
        console.error("Telemetry fetch error:", err);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Failed to load meteorological and soil telemetry.",
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  // Fetch provider connection statuses for the selected site
  const fetchProviderStatuses = useCallback(
    async (location: PlatformLocation) => {
      try {
        const params = new URLSearchParams({
          lat: location.latitude.toString(),
          lon: location.longitude.toString(),
        });
        const res = await fetch(`/api/providers?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.providers)) {
            setProviders(data.providers);
          }
        }
      } catch (err) {
        console.warn("Provider status check error:", err);
      }
    },
    [],
  );

  // Load data whenever the selected site changes
  useEffect(() => {
    if (!selectedLocation) return;
    setTelemetry(null);
    fetchTelemetry(selectedLocation);
    fetchProviderStatuses(selectedLocation);
  }, [selectedLocation, fetchTelemetry, fetchProviderStatuses]);

  if (!selectedLocation) {
    return (
      <LocationPicker
        onSelect={(location) => {
          setTelemetry(null);
          setSelectedLocation(location);
        }}
      />
    );
  }

  const powerStatus =
    providers.find((p) => p.id === "nasa_power")?.status === "Connected"
      ? "Connected"
      : isLoading
        ? "Loading"
        : "Error";

  const geminiAvailable =
    providers.find((p) => p.id === "gemini_ai")?.status === "Configured" ||
    providers.find((p) => p.id === "ollama_ai")?.status === "Configured";

  const displayElevation =
    telemetry?.location.elevationMeters ??
    (selectedLocation.elevationMeters > 0
      ? selectedLocation.elevationMeters
      : null);

  return (
    <div className="min-h-screen bg-[#F5F3E9] text-[#28301C] flex font-sans overflow-x-clip">
      {/* 1. Left Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-40 border-r border-[#E2E6DA] bg-[#FFFFFF] shadow-sm justify-between">
        <div className="flex flex-col flex-1 overflow-y-auto">
          {/* Logo & Platform Name Header */}
          <div className="p-5 border-b border-[#E2E6DA] flex items-center gap-3 bg-[#FFFFFF]">
            <GaiaLogo />
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xl font-black tracking-tight text-[#28301C]">
                  GAIA
                </span>
                <Badge
                  variant="outline"
                  className="border-[#41644A]/40 bg-[#EEF0E6] text-[#243B2A] font-mono text-[9px] font-bold"
                >
                  MVP
                </Badge>
                <Badge
                  variant="outline"
                  className="border-amber-300 bg-amber-50 text-amber-900 font-mono text-[9px] font-bold"
                >
                  PROTOTYPE
                </Badge>
              </div>
              <p className="text-[11px] text-[#687365] font-medium leading-tight mt-0.5">
                Earth Intelligence &amp; Crop Advisor
              </p>
            </div>
          </div>

          {/* Selected Site Card in Sidebar */}
          <div className="p-4 border-b border-[#E2E6DA] bg-[#EEF0E6]/50">
            <div className="flex items-start gap-2.5">
              <div className="p-1.5 rounded-md bg-[#FFFFFF] border border-[#E2E6DA] text-[#41644A] shrink-0">
                <MapPin className="size-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-mono tracking-wider text-[#687365] block font-semibold">
                  Selected Farm Site
                </span>
                <h4 className="text-xs font-bold text-[#28301C] leading-snug">
                  <span aria-hidden="true">{selectedLocation.flag}</span>{" "}
                  {selectedLocation.name}
                </h4>
                <div className="text-[10px] font-mono text-[#687365] mt-0.5">
                  {Math.abs(selectedLocation.latitude).toFixed(4)}°
                  {selectedLocation.latitude >= 0 ? "N" : "S"},{" "}
                  {Math.abs(selectedLocation.longitude).toFixed(4)}°
                  {selectedLocation.longitude >= 0 ? "E" : "W"}
                  {displayElevation ? ` (${displayElevation}m)` : ""}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLocation(null)}
                  className="mt-1.5 text-[10px] font-bold text-[#41644A] underline-offset-2 hover:underline cursor-pointer"
                >
                  Change place
                </button>
              </div>
            </div>
          </div>

          {/* Navigation Items List */}
          <nav className="p-3 space-y-1.5 flex-1">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#687365]">
              Main Sections
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 cursor-pointer text-left active:scale-[0.98] ${
                    isActive
                      ? "bg-[#41644A] text-white shadow-xs font-bold hover:bg-[#34503B]"
                      : "text-[#28301C] hover:bg-[#EEF0E6] hover:text-[#243B2A] active:bg-[#DCE2D5]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`size-4 shrink-0 ${isActive ? "text-white" : "text-[#41644A]"}`}
                    />
                    <div className="truncate">
                      <div className="truncate">{item.label}</div>
                      <div
                        className={`text-[10px] font-normal truncate ${isActive ? "text-white/80" : "text-[#687365]"}`}
                      >
                        {item.description}
                      </div>
                    </div>
                  </div>
                  {isActive && (
                    <ChevronRight className="size-3.5 text-white shrink-0 ml-1" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-4 border-t border-[#E2E6DA] bg-[#EEF0E6]/40 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#687365] flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#41644A] animate-pulse" />
              NASA POWER
            </span>
            <span className="font-bold text-[#28301C]">{powerStatus}</span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchTelemetry(selectedLocation, true)}
            disabled={isRefreshing || isLoading}
            className="w-full justify-center shadow-xs"
          >
            <RefreshCw
              data-icon="inline-start"
              className={`size-3.5 ${isRefreshing ? "animate-spin text-[#41644A]" : "text-[#41644A]"}`}
            />
            <span>{isRefreshing ? "Refreshing..." : "Refresh NASA Data"}</span>
          </Button>

          <div className="text-[10px] text-center text-[#687365] font-mono">
            Dataset: 2021–2025 (1,826 days)
          </div>
        </div>
      </aside>

      {/* 2. Mobile Top Navigation Bar (< lg screens) */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-30 flex items-center justify-between px-4 py-2.5 bg-[#FFFFFF] border-b border-[#E2E6DA] shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <GaiaLogo size={34} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-base font-bold text-[#28301C]">
                GAIA
              </span>
              <span className="text-[10px] text-[#687365] font-mono truncate">
                • {selectedLocation.shortLabel}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-lg border border-[#E2E6DA] bg-[#FFFFFF] text-[#28301C] cursor-pointer transition-all duration-150 hover:bg-[#EEF0E6] hover:border-[#41644A] active:scale-95 shrink-0"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? (
            <X className="size-5" />
          ) : (
            <Menu className="size-5" />
          )}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-xs flex">
          <div className="w-72 max-w-[85vw] bg-[#FFFFFF] border-r border-[#E2E6DA] h-full flex flex-col justify-between shadow-2xl p-4 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E6DA]">
                <div className="flex items-center gap-2">
                  <GaiaLogo size={32} />
                  <span className="font-mono font-bold text-base text-[#28301C]">
                    GAIA
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer p-1.5 rounded-md text-[#687365] transition-all duration-150 hover:bg-[#EEF0E6] hover:text-[#28301C]"
                  aria-label="Close navigation menu"
                >
                  <X className="size-5" />
                </button>
              </div>

              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold text-left transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                        isActive
                          ? "bg-[#41644A] text-white font-bold hover:bg-[#34503B]"
                          : "text-[#28301C] hover:bg-[#EEF0E6] hover:text-[#243B2A] active:bg-[#DCE2D5]"
                      }`}
                    >
                      <Icon
                        className={`size-4 shrink-0 ${isActive ? "text-white" : "text-[#41644A]"}`}
                      />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                fetchTelemetry(selectedLocation, true);
                setMobileMenuOpen(false);
              }}
              disabled={isRefreshing || isLoading}
              className="w-full min-h-[44px] mt-4"
            >
              <RefreshCw
                className={`size-3.5 mr-1.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh NASA Data</span>
            </Button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* 3. Main Content Container (Pushed right by sidebar on desktop) */}
      <div className="lg:pl-72 flex flex-col flex-1 min-h-screen w-full min-w-0">
        {/* Main Content Area */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 flex flex-col gap-6 w-full max-w-7xl mx-auto pt-16 lg:pt-8 min-w-0">
          {/* Prototype / POC Warning Banner */}
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <AlertTriangle className="size-4" />
            <AlertTitle className="font-bold">
              Prototype — Proof of Concept
            </AlertTitle>
            <AlertDescription className="text-amber-900/90">
              GAIA was built in ~12 hours for the NASA Space Apps Challenge.
              It&apos;s a proof of concept, not production software — data may be
              incomplete and AI output may be wrong. Please don&apos;t use it for
              real farming or financial decisions.
            </AlertDescription>
          </Alert>

          {/* Selected Location Banner */}
          <Card className="border-[#E2E6DA] bg-[#FFFFFF] shadow-xs">
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex size-9 items-center justify-center rounded-lg bg-[#EEF0E6] border border-[#E2E6DA] text-lg shrink-0">
                  <span aria-hidden="true">{selectedLocation.flag}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#28301C]">
                      {selectedLocation.name}
                    </h2>
                    <Badge
                      variant="outline"
                      className="border-[#41644A]/40 bg-[#EEF0E6] text-[#243B2A] font-semibold text-[10px]"
                    >
                      Active Site
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#687365] mt-0.5">
                    <span>
                      Latitude:{" "}
                      {Math.abs(selectedLocation.latitude).toFixed(4)}°
                      {selectedLocation.latitude >= 0 ? "N" : "S"}
                    </span>
                    <span>
                      Longitude:{" "}
                      {Math.abs(selectedLocation.longitude).toFixed(4)}°
                      {selectedLocation.longitude >= 0 ? "E" : "W"}
                    </span>
                    <span>
                      Elevation:{" "}
                      {displayElevation
                        ? `${displayElevation.toLocaleString()}m`
                        : "Loading from NASA..."}
                    </span>
                    <span className="text-[#E2E6DA] hidden sm:inline">•</span>
                    <span className="whitespace-normal">
                      {selectedLocation.climateZone.split(" (")[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <Badge
                  variant="outline"
                  className="border-[#E2E6DA] bg-[#EEF0E6]/60 font-mono text-[11px] text-[#243B2A] px-3 py-1 whitespace-normal sm:whitespace-nowrap text-center"
                >
                  Dataset: 2021-01-01 to 2025-12-31 (1,826 days)
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedLocation(null)}
                  className="w-full sm:w-auto"
                >
                  <MapPin data-icon="inline-start" className="size-3.5" />
                  <span>Change place</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Global Error Banner */}
          {errorMsg && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertTitle>NASA POWER Telemetry Notice</AlertTitle>
              <AlertDescription>{errorMsg}</AlertDescription>
            </Alert>
          )}

          {/* Tab 1: Dashboard */}
          {activeTab === "dashboard" && (
            <div className="flex flex-col gap-6">
              {isLoading && !telemetry ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E6DA] bg-[#FFFFFF] py-20 shadow-xs">
                  <RefreshCw className="size-8 text-[#41644A] animate-spin mb-3" />
                  <p className="text-sm font-semibold text-[#28301C]">
                    Retrieving 5-Year Historical Environmental Records from NASA
                    POWER API...
                  </p>
                  <p className="text-xs text-[#687365] mt-1 font-mono">
                    Ingesting 10 parameters for {selectedLocation.shortLabel}{" "}
                    (2021–2025).
                  </p>
                </div>
              ) : telemetry ? (
                <>
                  {/* Quick Farmer Shortcuts */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <Card className="border-[#E2E6DA] bg-[#FFFFFF] shadow-xs hover:border-[#41644A] transition-all">
                      <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-[#EEF0E6] text-[#41644A]">
                            <ClipboardList className="size-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#28301C]">
                              My Farm &amp; Fields
                            </h3>
                            <p className="text-xs text-[#687365] mt-0.5">
                              Check field plots and log watering or harvests.
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveTab("farmer_adss")}
                          className="w-full justify-between text-xs font-semibold"
                        >
                          <span>Open My Farm</span>
                          <ArrowRight className="size-3.5 text-[#41644A]" />
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-[#E2E6DA] bg-[#FFFFFF] shadow-xs hover:border-[#41644A] transition-all">
                      <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-[#EEF0E6] text-[#41644A]">
                            <Sprout className="size-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#28301C]">
                              What to Plant
                            </h3>
                            <p className="text-xs text-[#687365] mt-0.5">
                              15 vegetables ranked for season, water and heat.
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveTab("crops")}
                          className="w-full justify-between text-xs font-semibold"
                        >
                          <span>View Crops</span>
                          <ArrowRight className="size-3.5 text-[#41644A]" />
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-[#E2E6DA] bg-[#FFFFFF] shadow-xs hover:border-[#41644A] transition-all">
                      <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-[#EEF0E6] text-[#41644A]">
                            <DollarSign className="size-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#28301C]">
                              Crop Profits &amp; Prices
                            </h3>
                            <p className="text-xs text-[#687365] mt-0.5">
                              Local market prices and estimated $/acre income.
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveTab("economics")}
                          className="w-full justify-between text-xs font-semibold"
                        >
                          <span>Check Profits</span>
                          <ArrowRight className="size-3.5 text-[#41644A]" />
                        </Button>
                      </CardContent>
                    </Card>

                    <Card className="border-[#E2E6DA] bg-[#FFFFFF] shadow-xs hover:border-[#41644A] transition-all">
                      <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-[#EEF0E6] text-[#41644A]">
                            <Sparkles className="size-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-[#28301C]">
                              Smart Farm Advisor
                            </h3>
                            <p className="text-xs text-[#687365] mt-0.5">
                              Ask questions about watering, planting &amp; weather.
                            </p>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveTab("advisor")}
                          className="w-full justify-between text-xs font-semibold"
                        >
                          <span>Ask Advisor</span>
                          <ArrowRight className="size-3.5 text-[#41644A]" />
                        </Button>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Main Weather & Soil Metrics */}
                  <DashboardMetrics
                    location={telemetry.location}
                    latestObservation={telemetry.latestObservation}
                    summaryStats={telemetry.summaryStats}
                    parameterMetadata={telemetry.parameterMetadata}
                    retrievalTimestamp={telemetry.retrievalTimestamp}
                    isCached={telemetry.isCached}
                    providerStatus={powerStatus}
                    soilProfile={telemetry.soilProfile}
                    provenance={telemetry.provenance}
                  />

                  {/* Satellite Imagery Preview */}
                  <div className="grid grid-cols-1 gap-6">
                    <div>
                      <NasaInteractiveMap
                        lat={selectedLocation.latitude}
                        lon={selectedLocation.longitude}
                        locationName={selectedLocation.name}
                      />
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* Tab 2: Farmer ADSS */}
          {activeTab === "farmer_adss" && (
            <div className="flex flex-col gap-6">
              <FarmerDashboardSection location={selectedLocation} />
            </div>
          )}

          {/* Tab 3: Crop Recommendations */}
          {activeTab === "crops" && (
            <div className="flex flex-col gap-6">
              <CropRecommendationsSection location={selectedLocation} />
            </div>
          )}

          {/* Tab 3: Historical Data */}
          {activeTab === "historical" && telemetry && (
            <div className="flex flex-col gap-6">
              <HistoricalDataSection
                monthlyAggregates={telemetry.monthlyAggregates}
                recentObservations={telemetry.recentDailyObservations}
                totalObservationsCount={telemetry.totalObservationsCount}
                parameterMetadata={telemetry.parameterMetadata}
              />
            </div>
          )}

          {/* Tab 4: Farm Benefits & Profitability */}
          {activeTab === "economics" && (
            <div className="flex flex-col gap-6">
              <FarmEconomicsSection location={selectedLocation} />
            </div>
          )}

          {/* Tab 5: AI Advisor */}
          {activeTab === "advisor" && (
            <div className="flex flex-col gap-6">
              <AiAdvisorSection
                telemetry={telemetry}
                geminiAvailable={geminiAvailable}
              />
            </div>
          )}

          {/* Tab 6: Data Sources Panel */}
          {activeTab === "providers" && (
            <div className="flex flex-col gap-6">
              <DataSourcesPanel
                providers={providers}
                isLoading={isLoading}
                onRefresh={() => fetchProviderStatuses(selectedLocation)}
              />
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="mt-auto border-t border-[#E2E6DA] bg-[#FFFFFF] py-4 text-xs text-[#687365]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-bold text-[#28301C]">
                GAIA Environmental Platform
              </span>
              <span>•</span>
              <span>NASA POWER (2021–2025)</span>
              <span>•</span>
              <span>USDA NRCS SSURGO</span>
              <span>•</span>
              <span>UA Cooperative Extension</span>
            </div>
            <div className="flex flex-col gap-1 sm:items-end">
              <div className="text-[11px] font-mono break-all sm:break-normal">
                Selected Site: {selectedLocation.name} (
                {Math.abs(selectedLocation.latitude).toFixed(4)}°
                {selectedLocation.latitude >= 0 ? "N" : "S"},{" "}
                {Math.abs(selectedLocation.longitude).toFixed(4)}°
                {selectedLocation.longitude >= 0 ? "E" : "W"})
              </div>
              <div className="text-[11px] font-mono font-semibold text-amber-800">
                Prototype / POC — built in ~12 hours. Not for production use.
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
