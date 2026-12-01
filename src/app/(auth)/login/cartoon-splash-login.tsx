"use client"

import * as React from "react"
import { useActionState } from "react"
import Link from "next/link"
import { Mail, LockKeyhole, Loader2 } from "lucide-react"

import { loginAction, type LoginState } from "./actions"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ThemeToggle } from "@/components/theme-toggle"
import { ModemSound } from "@/components/modem-sound"

const initialState: LoginState = {}

export function CartoonSplashLogin() {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  )

  return (
    <main
      className={`cartoon-splash relative min-h-screen w-full overflow-hidden bg-[#0a0a2a] grid grid-cols-1 sm:grid-cols-2 grid-rows-[auto_1fr] gap-0 lg:col-span-2 ${isPending ? "fade-out" : ""}`}
    >
      <ModemSound />
      <div className="absolute inset-0 border-[8px] border-[#ff00ff] pointer-events-none z-50">
        <div className="absolute top-0 left-0 w-full h-[4px] bg-[#ffff00]" />
        <div className="absolute bottom-0 left-0 w-full h-[4px] bg-[#ffff00]" />
        <div className="absolute left-0 top-0 h-full w-[4px] bg-[#ffff00]" />
        <div className="absolute right-0 top-0 h-full w-[4px] bg-[#ffff00]" />
        <div className="absolute top-0 left-0 w-4 h-4 border-t-[4px] border-l-[4px] border-[#ffff00]" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-[4px] border-r-[4px] border-[#ffff00]" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-[4px] border-l-[4px] border-[#ffff00]" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-[4px] border-r-[4px] border-[#ffff00]" />
      </div>

      <div
        className="absolute inset-0 pointer-events-none z-40 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)",
          backgroundSize: "12px 12px",
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none z-45"
        style={{
          background:
            "linear-gradient(to bottom, rgba(255,255,255,0) 50%, rgba(0,0,0,0.12) 51%), linear-gradient(to top, rgba(0,0,0,0.08) 50%, transparent 51%)",
          backgroundSize: "100% 4px",
          backgroundRepeat: "repeat",
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none z-48 opacity-15"
        style={{
          backgroundImage:
            "url(data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E)",
        }}
      />

      <section className="col-span-2 h-auto">
        <img
          src="/images/banner-retrovault.jpg"
          alt="RetroVault banner"
          className="w-[80%] h-auto block max-h-[30vh] object-cover rounded-[16px] mx-auto"
          loading="eager"
          decoding="async"
        />
      </section>

      <section className="relative z-20 min-w-0 border-[5px] border-black shadow-[10px_10px_0_#ff00ff] flex flex-col items-center justify-center p-8">
        <img
          src="/images/login-left-bg.jpg"
          alt="Toy room illustration"
          className="w-[75%] h-auto object-contain block mx-auto rounded-[8px]"
          loading="eager"
          decoding="async"
        />
      </section>

      <section className="relative z-20 flex flex-col items-center justify-center p-8 min-w-0">
        <div className="absolute top-4 right-4 z-50">
          <ThemeToggle />
        </div>

        <div className="cartoon-card bg-[#f8f3ff] border-[5px] border-black shadow-[10px_10px_0_#ff00ff] rounded-xl w-full max-w-md p-8 animate-[popIn_0.6s_cubic-bezier(0.175,0.885,0.32,1.275)_forwards]">
          <h2 className="text-[#0a0a2a] font-black text-2xl uppercase mb-4 leading-none text-center">
            Sign in
          </h2>
          <p className="text-[#0a0a2a] text-sm mb-6 font-bold leading-relaxed text-center">
            Enter your account details to continue.
          </p>

          <form action={formAction} className="flex flex-col gap-5">
            <FieldGroup>
              <Field>
                <FieldLabel
                  htmlFor="email"
                  className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em]"
                >
                  Email
                </FieldLabel>
                <div className="relative mt-1">
                  <Mail className="text-[#ff00ff] pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    className="pl-9 border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                    required
                  />
                </div>
              </Field>

              <Field>
                <FieldLabel
                  htmlFor="password"
                  className="text-[#0a0a2a] font-bold text-sm uppercase tracking-[0.1em] mt-4"
                >
                  Password
                </FieldLabel>
                <div className="relative mt-1">
                  <LockKeyhole className="text-[#ff00ff] pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pl-9 border-[3px] border-black bg-white shadow-[3px_3px_0_#ff00ff] focus:border-[#ff00ff] focus:shadow-none transition-all"
                    required
                  />
                </div>
              </Field>
            </FieldGroup>

            {state.error ? (
              <p
                role="alert"
                className="text-[#ff0000] text-sm font-bold mt-2 border-[2px] border-[#ff0000] bg-[#ff0000]/10 px-3 py-1 rounded"
              >
                {state.error}
              </p>
            ) : null}

            <Button
              type="submit"
              size="lg"
              className="border-[3px] border-black bg-[#ffff00] text-[#0a0a2a] font-black uppercase tracking-[0.1em] shadow-[4px_4px_0_#ff00ff] hover:bg-[#ff00ff] hover:text-[#0a0a2a] active:shadow-none active:translate-[2px_2px] transition-all disabled:opacity-50 disabled:pointer-events-none"
              disabled={isPending}
            >
              {isPending ? (
                <>
                  <Loader2
                    className="animate-spin mr-2 w-4 h-4"
                    data-icon="inline-start"
                  />
                  Signing in
                </>
              ) : (
                "Sign in"
              )}
            </Button>
          </form>

          <p className="mt-8 text-sm font-bold">
            New to RadStash?{" "}
            <Link
              href="/signup"
              className="font-black text-[#ff00ff] underline decoration-2 underline-offset-4 decoration-[#ff00ff] hover:text-[#0a0a2a] transition-colors"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
