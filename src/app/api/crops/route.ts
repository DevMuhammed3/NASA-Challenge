import { NextRequest, NextResponse } from "next/server";
import { getHistoricalEnvironmentalData } from "@/lib/services/nasa-power";
import {
  DEFAULT_PLATFORM_LOCATION,
  getPlatformLocationById,
} from "@/lib/config/location";
import { evaluateAllCrops } from "@/lib/crops/suitability-engine";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const latRaw = searchParams.get("lat");
    const lonRaw = searchParams.get("lon");
    const latParam = latRaw === null ? NaN : Number(latRaw);
    const lonParam = lonRaw === null ? NaN : Number(lonRaw);
    const locationName = searchParams.get("name") || undefined;
    const knownLocation = getPlatformLocationById(searchParams.get("id"));

    const lat = Number.isFinite(latParam)
      ? latParam
      : knownLocation?.latitude ?? DEFAULT_PLATFORM_LOCATION.latitude;
    const lon = Number.isFinite(lonParam)
      ? lonParam
      : knownLocation?.longitude ?? DEFAULT_PLATFORM_LOCATION.longitude;

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return NextResponse.json(
        {
          status: "Error",
          error:
            "Invalid coordinates. Latitude must be -90..90 and Longitude -180..180.",
        },
        { status: 400 }
      );
    }

    // 1. Fetch real NASA POWER observations for the selected site
    const telemetry = await getHistoricalEnvironmentalData(lat, lon, {
      locationName: locationName ?? knownLocation?.name,
    });

    // 2. Run deterministic evidence-based crop suitability evaluation
    const summary = evaluateAllCrops(telemetry);

    return NextResponse.json({
      status: "Success",
      summary,
      telemetry: {
        location: telemetry.location,
        retrievalTimestamp: telemetry.retrievalTimestamp,
        summaryStats: telemetry.summaryStats,
        latestObservation: telemetry.latestObservation,
        sourceName: telemetry.sourceName,
      },
    });
  } catch (error) {
    console.error("GET /api/crops error:", error);
    return NextResponse.json(
      {
        status: "Error",
        error:
          error instanceof Error
            ? error.message
            : "Failed to evaluate crop recommendations",
      },
      { status: 500 }
    );
  }
}
