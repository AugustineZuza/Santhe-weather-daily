import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { addSubscriber, findSubscriber, removeSubscriber } from "@/lib/subscribers"
import { ensureDailyWeatherEmailJob } from "@/lib/scheduler"
import { sendSubscriptionConfirmationEmail } from "@/lib/email"

const subscriberSchema = z.object({
  email: z.string().email("Invalid email address"),
  phone: z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined),
  smsOptIn: z.boolean().optional(),
})

const emailOnlySchema = subscriberSchema.pick({ email: true })

export const runtime = "nodejs"

export async function GET(request: NextRequest) {
  ensureDailyWeatherEmailJob()

  const email = request.nextUrl.searchParams.get("email")
  if (!email) {
    return NextResponse.json(
      { subscribed: false, message: "Email query parameter is required" },
      { status: 400 },
    )
  }

  const record = await findSubscriber(email)
  if (!record) {
    return NextResponse.json({ subscribed: false })
  }

  return NextResponse.json({
    subscribed: true,
    email: record.email,
    phone: record.phone ?? null,
    smsOptIn: Boolean(record.smsOptIn && record.phone),
  })
}

export async function POST(request: NextRequest) {
  ensureDailyWeatherEmailJob()

  const body = await request.json().catch(() => null)
  const parsed = subscriberSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { subscribed: false, message: parsed.error.issues[0]?.message ?? "Invalid email" },
      { status: 400 },
    )
  }

  const { email, phone, smsOptIn } = parsed.data

  if (smsOptIn && !phone) {
    return NextResponse.json(
      { subscribed: false, message: "Phone number is required to receive SMS alerts." },
      { status: 400 },
    )
  }

  const existing = await findSubscriber(email)
  const record = await addSubscriber({ email, phone, smsOptIn })

  let confirmationSent = false
  let message: string
  let statusCode = 201

  if (existing) {
    message = "Subscription preferences updated. We'll continue sending daily updates."
    statusCode = 200
  } else {
    try {
      confirmationSent = await sendSubscriptionConfirmationEmail(record.email)
    } catch (error) {
      console.error("Subscription confirmation email failed", error)
    }

    message = confirmationSent
      ? "Thanks for subscribing! A confirmation email is on its way."
      : "Thanks for subscribing! Daily updates will start immediately, but we couldn't send the confirmation email."
  }

  return NextResponse.json(
    {
      subscribed: true,
      email: record.email,
      phone: record.phone ?? null,
      smsOptIn: Boolean(record.smsOptIn && record.phone),
      confirmationSent,
      alreadySubscribed: Boolean(existing),
      message,
    },
    { status: statusCode },
  )
}

export async function DELETE(request: NextRequest) {
  ensureDailyWeatherEmailJob()

  const body = await request.json().catch(() => null)
  const parsed = emailOnlySchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      { unsubscribed: false, message: parsed.error.issues[0]?.message ?? "Invalid email" },
      { status: 400 },
    )
  }

  const { email } = parsed.data
  const removed = await removeSubscriber(email)

  if (!removed) {
    return NextResponse.json({ unsubscribed: false, message: "We couldn't find that subscription." }, { status: 404 })
  }

  return NextResponse.json({ unsubscribed: true, message: "You've been unsubscribed from Santhe daily weather emails." })
}
