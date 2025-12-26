import { type NextRequest } from "next/server"

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY
const SANTHE_LAT = -13.0147
const SANTHE_LON = 33.4833

async function parseOpenWeatherResponse<T>(response: Response, context: string): Promise<T> {
  const rawBody = await response.text()

  let parsedBody: any = null
  if (rawBody) {
    try {
      parsedBody = JSON.parse(rawBody)
    } catch {
      parsedBody = rawBody
    }
  }

  if (!response.ok) {
    const errorMessage =
      typeof parsedBody === "object" && parsedBody && "message" in parsedBody
        ? String((parsedBody as Record<string, unknown>).message)
        : rawBody || response.statusText || "Unknown OpenWeather API error"

    throw new Error(`[OpenWeather] ${context}: ${errorMessage}`)
  }

  return (parsedBody as T) ?? ({} as T)
}

interface OpenWeatherCurrentResponse {
  main: {
    temp: number
    humidity: number
  }
  wind: {
    speed: number
  }
  weather: Array<{
    description: string
    icon: string
  }>
  rain?: {
    "1h"?: number
  }
  dt: number
}

interface OpenWeatherForecastResponse {
  list: Array<{
    dt: number
    main: {
      temp_min: number
      temp_max: number
      humidity: number
    }
    wind: {
      speed: number
    }
    weather: Array<{
      description: string
      icon: string
    }>
    rain?: {
      "3h"?: number
    }
  }>
}

export interface WeatherSnapshot {
  current: {
    temp: number
    humidity: number
    windSpeed: number
    description: string
    icon: string
    rainfall: number
  }
  forecast: Array<{
    date: string
    tempMin: number
    tempMax: number
    humidity: number
    windSpeed: number
    rainfall: number
    icon: string
    description: string
  }>
  timestamp: string
}

export async function getWeatherData(): Promise<WeatherSnapshot> {
  if (!OPENWEATHER_API_KEY) {
    throw new Error(
      "OpenWeather API key not configured. Please add OPENWEATHER_API_KEY to your environment variables.",
    )
  }

  // Fetch current weather
  const currentResponse = await fetch(
    `https://api.openweathermap.org/data/2.5/weather?lat=${SANTHE_LAT}&lon=${SANTHE_LON}&units=metric&appid=${OPENWEATHER_API_KEY}`,
    { cache: "no-store" },
  )

  const currentData = await parseOpenWeatherResponse<OpenWeatherCurrentResponse>(
    currentResponse,
    "current weather data",
  )

  // Fetch 5-day forecast
  const forecastResponse = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${SANTHE_LAT}&lon=${SANTHE_LON}&units=metric&appid=${OPENWEATHER_API_KEY}`,
    { cache: "no-store" },
  )

  const forecastData = await parseOpenWeatherResponse<OpenWeatherForecastResponse>(
    forecastResponse,
    "forecast data",
  )

  // Process forecast data - group by day and get daily stats
  const dailyForecasts = new Map<string, Array<(typeof forecastData.list)[number]>>()

  forecastData.list.forEach((item) => {
    const forecastDate = new Date(item.dt * 1000)
    const dateKey = forecastDate.toISOString().split("T")[0]
    if (!dailyForecasts.has(dateKey)) {
      dailyForecasts.set(dateKey, [])
    }
    dailyForecasts.get(dateKey)?.push(item)
  })

  const forecast = Array.from(dailyForecasts.entries())
    .sort(([a], [b]) => new Date(a).getTime() - new Date(b).getTime())
    .slice(0, 5)
    .map(([dateKey, items]) => {
      const tempMins = items.map((i) => i.main.temp_min)
      const tempMaxs = items.map((i) => i.main.temp_max)
      const humidities = items.map((i) => i.main.humidity)
      const windSpeeds = items.map((i) => i.wind.speed)
      const rainfalls = items.map((i) => i.rain?.["3h"] || 0)

      const midItem = items[Math.floor(items.length / 2)]

      return {
        date: new Date(`${dateKey}T00:00:00Z`).toISOString(),
        tempMin: Math.min(...tempMins),
        tempMax: Math.max(...tempMaxs),
        humidity: Math.round(humidities.reduce((a, b) => a + b, 0) / humidities.length),
        windSpeed: Number((windSpeeds.reduce((a, b) => a + b, 0) / windSpeeds.length).toFixed(1)),
        rainfall: Number(rainfalls.reduce((a, b) => a + b, 0).toFixed(1)),
        icon: midItem.weather[0].icon,
        description: midItem.weather[0].description,
      }
    })

  return {
    current: {
      temp: currentData.main.temp,
      humidity: currentData.main.humidity,
      windSpeed: currentData.wind.speed,
      description: currentData.weather[0].description,
      icon: currentData.weather[0].icon,
      rainfall: currentData.rain?.["1h"] || 0,
    },
    forecast,
    timestamp: new Date(currentData.dt * 1000).toISOString(),
  }
}
