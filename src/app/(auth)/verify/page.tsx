import Link from "next/link"

import { ThemeToggle } from "@/components/theme-toggle"
import { Banner } from "@/components/banner"

import { VerifyForm } from "./verify-form"

export const metadata = {
  title: "Verify your email · RadStash",
}

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  return (
    <main className="auth-layout grid-cols-1">
      <section className="auth-form-side">
        <div className="absolute top-4 right-4 z-10">
          <ThemeToggle />
        </div>

        <Banner
          title="Finish creating your account"
          subtitle="Your email was verified from this invite link. Choose a password to set up your account."
        />

        {token ? (
          <VerifyForm token={token} />
        ) : (
          <div className="border-destructive bg-destructive/10 text-destructive rounded-[2px] border-2 px-3 py-2 text-sm font-bold">
            This invite link is missing its verification code. Ask an admin to
            resend the invite.
          </div>
        )}

        <p className="mt-8 text-sm font-semibold">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-display font-black tracking-wide uppercase underline decoration-2 underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </section>
    </main>
  )
}
