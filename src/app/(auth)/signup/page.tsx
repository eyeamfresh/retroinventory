import Link from "next/link"

import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Banner } from "@/components/banner"

import { SignupForm } from "./signup-form"

export const metadata = {
  title: "Create account · RadStash",
}

export default function SignupPage() {
  return (
    <main className="auth-layout grid-cols-1">
      <section className="auth-form-side">
        <div className="absolute top-4 right-4 z-10">
          <ThemeToggle />
        </div>

        <Banner
          title="Create your account"
          subtitle="Start your personal collection. You will verify your email and pick a password in the next step."
        />

        <div className="auth-form-card mt-8">
          <div className="mb-8 flex flex-col gap-5">
            <div className="auth-brand-mobile">
              <Logo className="size-7 shrink-0" />
              <span className="font-display text-sm font-black tracking-wide">
                RadStash
              </span>
            </div>
          </div>

          <SignupForm />

          <p className="mt-8 text-sm font-semibold">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-display font-black tracking-wide uppercase underline decoration-2 underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
