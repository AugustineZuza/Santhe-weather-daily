import dotenv from "dotenv"

dotenv.config({ path: ".env.local" })
if (!process.env.OPENWEATHER_API_KEY) {
  dotenv.config()
}

console.info("[manual-send] OPENWEATHER_API_KEY present:", Boolean(process.env.OPENWEATHER_API_KEY))

async function main() {
  try {
    const { sendDailyWeatherEmails } = await import("../lib/scheduler")
    console.info("[manual-send] Triggering daily weather email dispatch...")
    await sendDailyWeatherEmails()
    console.info("[manual-send] Completed sending daily weather emails.")
  } catch (error) {
    console.error("[manual-send] Failed to send daily weather emails", error)
    process.exitCode = 1
  }
}

void main()
