const STORAGE_KEY = "santhe-subscriber-email"

interface SubscriptionResponse {
  subscribed: boolean
  message?: string
  alreadySubscribed?: boolean
  confirmationSent?: boolean
  email?: string
  phone?: string | null
  smsOptIn?: boolean
}

interface UnsubscribeResponse {
  unsubscribed: boolean
  message?: string
}

interface SubscriptionPayload {
  email: string
  phone?: string
  smsOptIn?: boolean
}

export function getStoredSubscriberEmail(): string | null {
  if (typeof window === "undefined") {
    return null
  }

  return window.localStorage.getItem(STORAGE_KEY)
}

export function storeSubscriberEmail(email: string) {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.setItem(STORAGE_KEY, email)
}

export function clearStoredSubscriberEmail() {
  if (typeof window === "undefined") {
    return
  }

  window.localStorage.removeItem(STORAGE_KEY)
}

export async function findSubscriber(email?: string): Promise<SubscriptionResponse & { email?: string }> {
  const resolvedEmail = email ?? getStoredSubscriberEmail()
  if (!resolvedEmail) {
    return { subscribed: false }
  }

  const response = await fetch(`/api/subscribers?email=${encodeURIComponent(resolvedEmail)}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  })

  if (!response.ok) {
    return { subscribed: false, message: "We couldn't confirm your subscription." }
  }

  const data = (await response.json()) as SubscriptionResponse
  return {
    ...data,
    email: resolvedEmail,
  }
}

export async function addSubscriber(payload: SubscriptionPayload): Promise<SubscriptionResponse> {
  const { email, phone, smsOptIn } = payload
  const response = await fetch("/api/subscribers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, phone, smsOptIn }),
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as SubscriptionResponse | null
    return data ?? { subscribed: false, message: "We couldn't subscribe you right now." }
  }

  const data = (await response.json()) as SubscriptionResponse
  if (data.subscribed) {
    storeSubscriberEmail(email)
  }
  return data
}

export async function unsubscribeSubscriber(email?: string): Promise<UnsubscribeResponse> {
  const resolvedEmail = email ?? getStoredSubscriberEmail()
  if (!resolvedEmail) {
    return { unsubscribed: false, message: "We couldn't find an email to unsubscribe." }
  }

  const response = await fetch("/api/subscribers", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email: resolvedEmail }),
  })

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as UnsubscribeResponse | null
    return data ?? { unsubscribed: false, message: "We couldn't unsubscribe you right now." }
  }

  const data = (await response.json()) as UnsubscribeResponse
  if (data.unsubscribed) {
    clearStoredSubscriberEmail()
  }
  return data
}
