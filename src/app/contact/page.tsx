"use client"

import * as React from "react"
import { useActionState } from "react"
import { Loader2 } from "lucide-react"

import { submitContactForm, type ContactState } from "./actions"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

const initialState: ContactState = {}

export default function ContactPage() {
  const [state, formAction, isPending] = useActionState(
    submitContactForm,
    initialState,
  )

  return (
    <main className="flex flex-col gap-6 min-h-screen">
      <div className="flex flex-col items-center justify-center p-8">
        <h1 className="text-[#0a0a2a] font-black text-2xl uppercase mb-4 leading-none text-center">
          Contact Us
        </h1>
        <p className="text-[#0a0a2a] text-sm mb-6 font-bold leading-relaxed text-center">
          Have a question or need help? Send us a message and we&rsquo;ll get back to you as soon as possible.
        </p>

        <div className="cartoon-card bg-[#f8f3ff] border-[5px] border-black shadow-[10px_10px_0_#ff00ff] rounded-xl w-full max-w-md p-8">
          <form action={formAction} className="flex flex-col gap-5">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="name" className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em]">
                  Name
                </FieldLabel>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Jane Doe"
                  required
                  className="mt-1 border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="email" className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em]">
                  Email
                </FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  required
                  className="mt-1 border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="subject" className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em]">
                  Subject
                </FieldLabel>
                <Input
                  id="subject"
                  name="subject"
                  type="text"
                  placeholder="General inquiry"
                  required
                  className="border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="message" className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em]">
                  Message
                </FieldLabel>
                <textarea
                  id="message"
                  name="message"
                  rows={5}
                  placeholder="How can we help you?"
                  required
                  className="border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                />
              </Field>
            </FieldGroup>

            {state.error ? (
              <p role="alert" className="form-error">{state.error}</p>
            ) : null}
            {state.ok ? (
              <p role="status" className="form-success">
                Your message was sent successfully.
              </p>
            ) : null}

            <Button
              type="submit"
              size="lg"
              disabled={isPending}
              className="border-[3px] border-black bg-[#ffff00] text-[#0a0a2a] font-black uppercase tracking-[0.1em] shadow-[4px_4px_0_#ff00ff] hover:bg-[#ff00ff] hover:text-[#0a0a2a] active:shadow-none active:translate-[2px_2px] transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {isPending ? (
                <>
                  <Loader2 className="animate-spin mr-2 size-4" data-icon="inline-start" />
                  Sending
                </>
              ) : (
                "Send Message"
              )}
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
