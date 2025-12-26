import { promises as fs } from "fs"
import path from "path"

export interface SubscriberRecord {
  email: string
  phone?: string
  smsOptIn?: boolean
  smsSubscribedAt?: string | null
  subscribedAt: string
}

const subscribersFilePath = path.join(process.cwd(), "data", "subscribers.json")

async function ensureStoreExists() {
  try {
    await fs.access(subscribersFilePath)
  } catch {
    const initial: SubscriberRecord[] = []
    await fs.mkdir(path.dirname(subscribersFilePath), { recursive: true })
    await fs.writeFile(subscribersFilePath, JSON.stringify(initial, null, 2), "utf8")
  }
}

export async function readSubscribers(): Promise<SubscriberRecord[]> {
  await ensureStoreExists()

  const contents = await fs.readFile(subscribersFilePath, "utf8")
  if (!contents.trim()) {
    return []
  }

  try {
    const parsed = JSON.parse(contents) as SubscriberRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function findSubscriber(email: string): Promise<SubscriberRecord | undefined> {
  const subscribers = await readSubscribers()
  return subscribers.find((subscriber) => subscriber.email.toLowerCase() === email.toLowerCase())
}

interface SubscriberInput {
  email: string
  phone?: string
  smsOptIn?: boolean
}

export async function addSubscriber(input: SubscriberInput): Promise<SubscriberRecord> {
  const { email, phone, smsOptIn } = input
  const subscribers = await readSubscribers()
  const existing = subscribers.find((subscriber) => subscriber.email.toLowerCase() === email.toLowerCase())
  const nowIso = new Date().toISOString()

  if (existing) {
    const updatedRecord: SubscriberRecord = {
      ...existing,
      phone: phone ?? existing.phone,
      smsOptIn: typeof smsOptIn === "boolean" ? smsOptIn : existing.smsOptIn,
      smsSubscribedAt:
        smsOptIn === true && existing.smsOptIn !== true
          ? nowIso
          : smsOptIn === false
            ? null
            : existing.smsSubscribedAt ?? null,
    }

    const updated = subscribers.map((subscriber) =>
      subscriber.email.toLowerCase() === email.toLowerCase() ? updatedRecord : subscriber,
    )
    await fs.writeFile(subscribersFilePath, JSON.stringify(updated, null, 2), "utf8")
    return updatedRecord
  }

  const newSubscriber: SubscriberRecord = {
    email,
    phone,
    smsOptIn,
    smsSubscribedAt: smsOptIn ? nowIso : null,
    subscribedAt: nowIso,
  }

  const updated = [...subscribers, newSubscriber]
  await fs.writeFile(subscribersFilePath, JSON.stringify(updated, null, 2), "utf8")

  return newSubscriber
}

export async function removeSubscriber(email: string): Promise<boolean> {
  const subscribers = await readSubscribers()
  const filtered = subscribers.filter((subscriber) => subscriber.email.toLowerCase() !== email.toLowerCase())

  if (filtered.length === subscribers.length) {
    return false
  }

  await fs.writeFile(subscribersFilePath, JSON.stringify(filtered, null, 2), "utf8")
  return true
}
