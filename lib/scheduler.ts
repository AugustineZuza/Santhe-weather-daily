import cron, { type ScheduledTask } from "node-cron"

import { readSubscribers } from "@/lib/subscribers"
import { getWeatherData, type WeatherSnapshot } from "@/lib/weather"
import { emailConfigSummary, sendWeatherEmail } from "@/lib/email"

const JOB_CRON_EXPRESSION = "0 6 * * *" // Every day at 06:00
const JOB_TIMEZONE = "Africa/Blantyre"

interface SchedulerState {
  started: boolean
  task?: ScheduledTask
}

const globalScheduler = globalThis as unknown as {
  __santheWeatherScheduler?: SchedulerState
}

function getSchedulerState(): SchedulerState {
  if (!globalScheduler.__santheWeatherScheduler) {
    globalScheduler.__santheWeatherScheduler = { started: false }
  }

  return globalScheduler.__santheWeatherScheduler
}

export function ensureDailyWeatherEmailJob(): ScheduledTask {
  const state = getSchedulerState()

  if (state.started && state.task) {
    return state.task
  }

  if (!cron.validate(JOB_CRON_EXPRESSION)) {
    throw new Error(`Invalid cron expression: ${JOB_CRON_EXPRESSION}`)
  }

  const task = cron.schedule(
    JOB_CRON_EXPRESSION,
    () => {
      void sendDailyWeatherEmails()
    },
    {
      timezone: JOB_TIMEZONE,
      scheduled: true,
    },
  )

  state.started = true
  state.task = task

  console.info(
    `[scheduler] Daily weather email job scheduled (${JOB_CRON_EXPRESSION} ${JOB_TIMEZONE}). ${emailConfigSummary()}`,
  )

  return task
}

export async function sendDailyWeatherEmails() {
  try {
    const [weather, subscribers] = await Promise.all([getWeatherData(), readSubscribers()])

    if (!subscribers.length) {
      console.info("[scheduler] No subscribers found for daily weather update.")
      return
    }

    const payload = buildEmailPayload(weather)

    await Promise.allSettled(
      subscribers.map(async (subscriber) => {
        try {
          await sendWeatherEmail(subscriber.email, payload)
          console.info(`[scheduler] Weather email sent to ${subscriber.email}`)
        } catch (err) {
          console.error(`[scheduler] Failed to send weather email to ${subscriber.email}`, err)
        }
      }),
    )
  } catch (error) {
    console.error("[scheduler] Failed to send daily weather emails", error)
  }
}

function buildEmailPayload(weather: WeatherSnapshot) {
  const location = "Santhe, Kasungu District"
  const timestamp = new Date(weather.timestamp)
  const formatter = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: JOB_TIMEZONE,
  })

  const formattedTimestamp = formatter.format(timestamp)
  const subject = `Santhe Weather Update – ${formattedTimestamp.split(",")[0]}`

  const textLines = [
    `Santhe Weather Update`,
    `Location: ${location}`,
    `Current Conditions (${formattedTimestamp})`,
    `Temperature: ${weather.current.temp.toFixed(1)}°C`,
    `Humidity: ${weather.current.humidity}%`,
    `Wind Speed: ${weather.current.windSpeed} m/s`,
    `Rainfall (last hour): ${weather.current.rainfall} mm`,
    "",
    "5-Day Forecast:",
  ]

  weather.forecast.forEach((day) => {
    const dayDate = new Date(day.date)
    const dayLabel = new Intl.DateTimeFormat("en-GB", {
      weekday: "long",
      month: "long",
      day: "numeric",
      timeZone: JOB_TIMEZONE,
    }).format(dayDate)

    textLines.push(
      `${dayLabel}: ${day.description} – Min ${day.tempMin.toFixed(1)}°C / Max ${day.tempMax.toFixed(1)}°C, Humidity ${day.humidity}%, Wind ${day.windSpeed} m/s, Rainfall ${day.rainfall} mm`,
    )
  })

  textLines.push("", "This email was sent automatically at 6 AM.")

  const text = textLines.join("\n")

  const forecastRows = weather.forecast
    .map((day) => {
      const dayDate = new Date(day.date)
      const dayLabel = new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        month: "short",
        day: "numeric",
        timeZone: JOB_TIMEZONE,
      }).format(dayDate)

      return `
        <tr>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5;">${dayLabel}</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5; text-transform: capitalize;">${day.description}</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5;">${day.tempMin.toFixed(1)}°C / ${day.tempMax.toFixed(1)}°C</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5;">${day.rainfall} mm</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5;">${day.humidity}%</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #e1e8f5;">${day.windSpeed} m/s</td>
        </tr>
      `
    })
    .join("")

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background-color: #f8fafc; padding: 24px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 16px 60px rgba(30, 64, 175, 0.15);">
        <tr>
          <td style="padding: 32px; background: linear-gradient(135deg, #1d4ed8, #0f172a); color: #ffffff;">
            <h1 style="margin: 0 0 8px; font-size: 28px;">Santhe Weather Update</h1>
            <p style="margin: 0; font-size: 16px;">${location}</p>
            <p style="margin: 12px 0 0; font-size: 14px; color: rgba(255, 255, 255, 0.8);">${formattedTimestamp}</p>
          </td>
        </tr>
        <tr>
          <td style="padding: 28px 32px;">
            <h2 style="margin: 0 0 16px; font-size: 22px; color: #0f172a;">Current Conditions</h2>
            <p style="margin: 0 0 12px; font-size: 16px; text-transform: capitalize;">${weather.current.description}</p>
            <div style="display: flex; flex-wrap: wrap; gap: 16px;">
              <div><strong>Temperature:</strong> ${weather.current.temp.toFixed(1)}°C</div>
              <div><strong>Humidity:</strong> ${weather.current.humidity}%</div>
              <div><strong>Wind Speed:</strong> ${weather.current.windSpeed} m/s</div>
              <div><strong>Rainfall:</strong> ${weather.current.rainfall} mm (last hour)</div>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding: 0 32px 28px;">
            <h2 style="margin: 0 0 16px; font-size: 22px; color: #0f172a;">5-Day Forecast</h2>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse; background-color: #f1f5f9; border-radius: 12px; overflow: hidden;">
              <thead>
                <tr style="background-color: #dbeafe; color: #1d4ed8;">
                  <th style="padding: 12px; text-align: left;">Day</th>
                  <th style="padding: 12px; text-align: left;">Summary</th>
                  <th style="padding: 12px; text-align: left;">Temperature</th>
                  <th style="padding: 12px; text-align: left;">Rainfall</th>
                  <th style="padding: 12px; text-align: left;">Humidity</th>
                  <th style="padding: 12px; text-align: left;">Wind</th>
                </tr>
              </thead>
              <tbody>
                ${forecastRows}
              </tbody>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding: 20px 32px; background-color: #0f172a; color: rgba(255, 255, 255, 0.8); text-align: center; font-size: 14px;">
            <p style="margin: 0;">Daily email sent automatically at 6 AM Africa/Blantyre time.</p>
            <p style="margin: 12px 0 0;">To unsubscribe, reply to this email or contact support.</p>
          </td>
        </tr>
      </table>
    </div>
  `

  return {
    subject,
    text,
    html,
  }
}
