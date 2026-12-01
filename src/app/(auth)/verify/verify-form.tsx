"use client"

import * as React from "react"
import { useActionState } from "react"
import { KeyRound, Loader2 } from "lucide-react"

import { verifyAction, type VerifyState } from "./actions"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const initialState: VerifyState = {}

export function VerifyForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(
    verifyAction,
    initialState,
  )

  return (
    <form action={formAction} className="auth-form-card mt-8 flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="password">Choose a password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            required
          />
          <FieldDescription>
            Use at least 8 characters for your new password.
          </FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="Repeat your password"
            minLength={8}
            required
          />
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
          <KeyRound data-icon="inline-start" />
        )}
        {isPending ? "Creating account" : "Set password and sign in"}
      </Button>
    </form>
  )
}
