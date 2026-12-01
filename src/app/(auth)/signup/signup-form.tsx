"use client"

import * as React from "react"
import { useActionState } from "react"
import Link from "next/link"
import { Check, Copy, Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"

import { requestAccount, type SignupState } from "./actions"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const initialState: SignupState = {}

export function SignupForm() {
  const [state, formAction, isPending] = useActionState(
    requestAccount,
    initialState,
  )
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function copyVerifyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      toast.error("Could not copy the link. Select and copy it manually.")
    }
  }

  if (state.ok) {
    return (
      <div className="flex flex-col gap-4">
        <div className="form-warning" role="status">
          <p className="font-display font-black uppercase">
            Request received for {state.email}
          </p>
          <p>
            {state.delivered
              ? "We sent a verification email. Open it within 48 hours to choose your password."
              : "Email delivery is not configured, so use the verification link below within 48 hours."}
          </p>
          {state.warning ? <p>{state.warning}</p> : null}
        </div>

        {state.verifyUrl ? (
          <>
            <a
              href={state.verifyUrl}
              className="code-block break-all underline"
            >
              {state.verifyUrl}
            </a>
            <Button
              type="button"
              variant="outline"
              onClick={() => copyVerifyUrl(state.verifyUrl!)}
            >
              {copied ? (
                <Check data-icon="inline-start" />
              ) : (
                <Copy data-icon="inline-start" />
              )}
              {copied ? "Copied" : "Copy verification link"}
            </Button>
          </>
        ) : null}

        <p className="text-sm font-semibold">
          Already set up?{" "}
          <Link href="/login" className="font-black underline">
            Sign in
          </Link>
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Full name</FieldLabel>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            maxLength={120}
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
          <FieldDescription>
            We will send a verification link to this address.
          </FieldDescription>
        </Field>
      </FieldGroup>

      {state.error ? (
        <p role="alert" className="form-error">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? (
          <Loader2 className="animate-spin" data-icon="inline-start" />
        ) : (
          <UserPlus data-icon="inline-start" />
        )}
        {isPending ? "Creating account" : "Create account"}
      </Button>
    </form>
  )
}
