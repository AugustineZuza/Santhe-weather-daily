"use client"

import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  addSubscriber,
  findSubscriber,
  getStoredSubscriberEmail,
  storeSubscriberEmail,
  unsubscribeSubscriber,
} from "@/lib/subscribers-client"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Loader2, Mail, MailCheck, ShieldAlert } from "lucide-react"

const subscriptionSchema = z.object({
  email: z.string().email("Please enter a valid email"),
})

type SubscriptionFormValues = z.infer<typeof subscriptionSchema>

interface SubscriptionDialogState {
  checked: boolean
  subscribed: boolean
  email?: string
}

export function SubscriptionDialog() {
  const storedEmail = useMemo(() => getStoredSubscriberEmail(), [])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [status, setStatus] = useState<SubscriptionDialogState>({ checked: false, subscribed: false })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUnsubscribing, setIsUnsubscribing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const form = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      email: storedEmail ?? "",
    },
  })

  useEffect(() => {
    form.reset({ email: status.email ?? storedEmail ?? "" })
  }, [form, status.email, storedEmail])

  useEffect(() => {
    async function loadStatus() {
      try {
        const response = await findSubscriber(storedEmail ?? undefined)
        if (response?.subscribed) {
          setStatus({ checked: true, subscribed: true, email: response.email })
          if (response.email) {
            storeSubscriberEmail(response.email)
          }
        } else {
          setStatus({ checked: true, subscribed: false })
        }
      } catch (err) {
        console.error("Failed to check subscription", err)
        setStatus({ checked: true, subscribed: false })
      }
    }

    void loadStatus()
  }, [storedEmail])

  async function onSubmit(values: SubscriptionFormValues) {
    setIsSubmitting(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await addSubscriber(values.email)
      if (result?.subscribed) {
        const resolvedEmail = result.email ?? values.email
        setStatus({ checked: true, subscribed: true, email: resolvedEmail })
        storeSubscriberEmail(resolvedEmail)
        setSuccess(result.message ?? "You're all set! We'll send daily weather updates at 6 AM.")
      } else {
        setError(result?.message ?? "We couldn't confirm your subscription. Please try again.")
      }
    } catch (err) {
      console.error("Failed to subscribe", err)
      setError("We couldn't subscribe you right now. Please try again in a moment.")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleUnsubscribe() {
    if (!status.email && !form.getValues("email")) {
      setError("We couldn't find an email to unsubscribe.")
      return
    }

    setIsUnsubscribing(true)
    setError(null)
    setSuccess(null)

    try {
      const email = status.email ?? form.getValues("email")
      const result = await unsubscribeSubscriber(email)
      if (result.unsubscribed) {
        setStatus({ checked: true, subscribed: false, email })
        form.reset({ email })
        setSuccess(result.message ?? "You've been unsubscribed from Santhe daily weather emails.")
      } else {
        setError(result.message ?? "We couldn't unsubscribe you right now. Please try again later.")
      }
    } catch (err) {
      console.error("Failed to unsubscribe", err)
      setError("We couldn't unsubscribe you right now. Please try again in a moment.")
    } finally {
      setIsUnsubscribing(false)
    }
  }

  const subscribedBadge = status.subscribed ? (
    <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
      <MailCheck className="mr-1 h-4 w-4" aria-hidden="true" /> Subscribed
    </Badge>
  ) : null

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200" disabled={!status.checked}>
          {status.checked ? (
            status.subscribed ? (
              <span className="flex items-center gap-2">
                <MailCheck className="h-5 w-5" aria-hidden="true" />
                Manage subscription
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Mail className="h-5 w-5" aria-hidden="true" />
                Subscribe for daily 6 AM updates
              </span>
            )
          ) : (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Checking subscription...
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader className="space-y-2">
          <DialogTitle className="flex items-center gap-2 text-2xl font-semibold">
            <Mail className="h-5 w-5" aria-hidden="true" />
            Daily Weather Emails
          </DialogTitle>
          <DialogDescription>
            Enter your email to receive Santhe's weather summary and farming highlights every morning at 6 AM.
          </DialogDescription>
          {subscribedBadge}
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {error && (
            <Alert variant="destructive">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {success && (
            <Alert className="border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-100">
              <MailCheck className="h-5 w-5" aria-hidden="true" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email address</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="you@example.com" autoComplete="email" {...field} />
                    </FormControl>
                    <FormDescription>We'll only use this to send one daily email. No spam, ever.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter className="flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                <DialogClose asChild>
                  <Button type="button" variant="outline" className="w-full sm:w-auto">
                    Close
                  </Button>
                </DialogClose>
                <div className="flex w-full flex-col sm:flex-row sm:items-center sm:justify-end gap-3">
                  {status.subscribed && (
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full sm:w-auto"
                      onClick={handleUnsubscribe}
                      disabled={isUnsubscribing}
                    >
                      {isUnsubscribing ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Unsubscribing...
                        </span>
                      ) : (
                        "Unsubscribe"
                      )}
                    </Button>
                  )}
                  <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        {status.subscribed ? "Updating" : "Subscribing"}...
                      </span>
                    ) : status.subscribed ? (
                      "Update email"
                    ) : (
                      "Subscribe"
                    )}
                  </Button>
                </div>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
