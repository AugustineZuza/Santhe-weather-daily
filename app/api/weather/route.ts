import { NextResponse } from "next/server"

import { getWeatherData } from "@/lib/weather"

export const runtime = "nodejs"

export async function GET() {
  try {
    const weatherData = await getWeatherData()
    return NextResponse.json(weatherData)
  } catch (error) {
    console.error("[v0] Weather API error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch weather data. Please try again later." },
      { status: 500 },
    )
  }
}
