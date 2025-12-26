import twilio from "twilio"

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN
const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER

type TwilioClient = ReturnType<typeof twilio>

let twilioClient: TwilioClient | null = null

function isSmsConfiguredInternal(): boolean {
  return Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM_NUMBER)
}

function getTwilioClient(): TwilioClient {
  if (!isSmsConfiguredInternal()) {
    throw new Error(
      "SMS transport is not configured. Please set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER environment variables.",
    )
  }

  if (!twilioClient) {
    twilioClient = twilio(TWILIO_ACCOUNT_SID!, TWILIO_AUTH_TOKEN!)
  }

  return twilioClient
}

export function isSmsConfigured(): boolean {
  return isSmsConfiguredInternal()
}

export function smsConfigSummary(): string {
  if (!isSmsConfiguredInternal()) {
    return "SMS transport not configured"
  }

  return `SMS transport configured for ${TWILIO_FROM_NUMBER}`
}

export async function sendSmsNotification(to: string, message: string) {
  const client = getTwilioClient()

  await client.messages.create({
    from: TWILIO_FROM_NUMBER!,
    to,
    body: message,
  })
}
