/**
 * Centralized Platform Location Configuration
 *
 * GAIA now supports multiple demo sites. The user chooses a site when the
 * platform opens; the selected site drives NASA POWER telemetry, satellite
 * imagery, crop suitability and every location label in the UI.
 *
 * USDA market prices, enterprise budgets and SSURGO soil surveys are
 * Arizona/United States reference data. For non-US sites they are treated
 * as planning analogs and clearly labelled as such in the interface.
 */

export interface LocationConfig {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  elevationMeters: number;
  climateZone: string;
  usdaHardinessZone: string;
  isFixed: boolean;
  description: string;
}

export interface PlatformLocation extends LocationConfig {
  id: "green_valley" | "giza" | "al_ahsa" | "custom";
  shortLabel: string;
  flag: string;
  /** USDA SSURGO soil survey only covers the United States. */
  hasUsdaSoilSurvey: boolean;
}

export const GREEN_VALLEY_LOCATION: PlatformLocation = {
  id: "green_valley",
  name: "Green Valley, Arizona, USA",
  shortLabel: "Green Valley, AZ",
  flag: "🇺🇸",
  region: "Pima County, Southern Arizona",
  country: "United States",
  latitude: 31.8543,
  longitude: -111.0,
  elevationMeters: 962, // ~3,156 ft (low-to-mid desert transition)
  climateZone: "BWh / BSh (Sonoran Warm Semi-Arid, High Solar, Bimodal Precipitation)",
  usdaHardinessZone: "Zone 9a / 9b (Average annual extreme minimum: -6.7°C to -1.1°C)",
  isFixed: false,
  hasUsdaSoilSurvey: true,
  description:
    "Santa Cruz Valley in southern Arizona: hot summers, mild winters with episodic freeze events, high solar irradiance, and a bimodal rainfall regime.",
};

export const GIZA_LOCATION: PlatformLocation = {
  id: "giza",
  name: "Giza, Egypt",
  shortLabel: "Giza, Egypt",
  flag: "🇪🇬",
  region: "Giza Governorate, Nile Valley",
  country: "Egypt",
  latitude: 30.0131,
  longitude: 31.2089,
  elevationMeters: 19,
  climateZone: "BWh (Hot Desert, Rainless Summer, Irrigated Nile Alluvium)",
  usdaHardinessZone: "Zone 10b / 11a (Average annual extreme minimum: 1.7°C to 7.2°C)",
  isFixed: false,
  hasUsdaSoilSurvey: false,
  description:
    "Nile Valley alluvial plain west of Cairo: hot rainless summers, mild winters, and agriculture dependent on canal and groundwater irrigation.",
};

export const AL_AHSA_LOCATION: PlatformLocation = {
  id: "al_ahsa",
  name: "Al-Ahsa Oasis, Saudi Arabia",
  shortLabel: "Al-Ahsa, Saudi Arabia",
  flag: "🇸🇦",
  region: "Eastern Province, Al-Ahsa Governorate",
  country: "Saudi Arabia",
  latitude: 25.3833,
  longitude: 49.5833,
  elevationMeters: 150,
  climateZone: "BWh (Hyper-Arid Desert Oasis, Extreme Summer Heat)",
  usdaHardinessZone: "Zone 10b / 11a (Average annual extreme minimum: 1.7°C to 7.2°C)",
  isFixed: false,
  hasUsdaSoilSurvey: false,
  description:
    "One of the world's largest desert oases: hyper-arid climate, extreme summer heat, and date-palm agriculture fed by artesian springs and irrigation networks.",
};

export const PLATFORM_LOCATIONS: PlatformLocation[] = [
  GREEN_VALLEY_LOCATION,
  GIZA_LOCATION,
  AL_AHSA_LOCATION,
];

export const DEFAULT_PLATFORM_LOCATION = GREEN_VALLEY_LOCATION;

export function getPlatformLocationById(
  id: string | null | undefined
): PlatformLocation | undefined {
  if (!id) return undefined;
  return PLATFORM_LOCATIONS.find((location) => location.id === id);
}

/** Rough bounding box used to decide whether USDA SSURGO can answer. */
export function isWithinUsdaSoilSurveyCoverage(
  latitude: number,
  longitude: number
): boolean {
  return (
    latitude >= 24 &&
    latitude <= 50 &&
    longitude >= -125 &&
    longitude <= -66
  );
}
