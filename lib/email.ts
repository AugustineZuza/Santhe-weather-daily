import nodemailer, { type Transporter } from "nodemailer"
import SMTPTransport from "nodemailer/lib/smtp-transport"

const SMTP_HOST = process.env.SMTP_HOST
const SMTP_PORT = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined
const SMTP_USER = process.env.SMTP_USER
const SMTP_PASSWORD = process.env.SMTP_PASSWORD
const SMTP_SECURE = process.env.SMTP_SECURE === "true"
const SMTP_FROM = process.env.SMTP_FROM ?? SMTP_USER
const SMTP_ALLOW_SELF_SIGNED = process.env.SMTP_ALLOW_SELF_SIGNED === "true"

let transporter: Transporter | null = null

function isEmailConfigured(): boolean {
  return Boolean(SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASSWORD && SMTP_FROM)
}

function getTransporter(): Transporter {
  if (!isEmailConfigured()) {
    throw new Error(
      "Email transport is not configured. Please set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and SMTP_FROM environment variables.",
    )
  }

  if (!transporter) {
    const transportOptions: SMTPTransport.Options = {
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE ?? SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD,
      },
    }

    if (SMTP_ALLOW_SELF_SIGNED) {
      transportOptions.tls = {
        rejectUnauthorized: false,
      }
      console.warn("SMTP_ALLOW_SELF_SIGNED enabled: accepting self-signed certificates. Use only in trusted environments.")
    }

    transporter = nodemailer.createTransport(transportOptions)
  }

  return transporter
}

export interface WeatherEmailPayload {
  subject: string
  text: string
  html: string
}

export async function sendWeatherEmail(to: string, payload: WeatherEmailPayload) {
  const mailer = getTransporter()

  await mailer.sendMail({
    from: SMTP_FROM,
    to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  })
}

export async function sendSubscriptionConfirmationEmail(to: string) {
  if (!isEmailConfigured()) {
    console.warn("Email transport not configured. Skipping subscription confirmation email.")
    return false
  }

  const payload: WeatherEmailPayload = {
    subject: "Welcome to Santhe Daily Weather Updates",
    text: `Thanks for subscribing to Santhe's daily weather briefing. We'll deliver the latest forecast and farming insights to this inbox every morning at 6 AM Africa/Blantyre.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="margin-bottom: 0.5rem;">Welcome to Santhe Daily Weather Updates</h2>
        <p>Thanks for subscribing! You'll now receive a detailed weather summary with farming highlights every morning at <strong>6 AM Africa/Blantyre</strong>.</p>
        <p>We'll keep you informed about rainfall expectations, temperature swings, and travel guidance so you can plan your day with confidence.</p>
        <p style="margin-top: 1.5rem;">Warm regards,<br />The Santhe Weather Team</p>
      </div>
    `,
  }

  try {
    await sendWeatherEmail(to, payload)
    return true
  } catch (err) {
    console.error("Failed to send subscription confirmation email", err)
    return false
  }
}

export function emailConfigSummary(): string {
  if (!isEmailConfigured()) {
    return "Email transport not configured"
  }

  return `Email transport configured for host ${SMTP_HOST}:${SMTP_PORT}`
}
