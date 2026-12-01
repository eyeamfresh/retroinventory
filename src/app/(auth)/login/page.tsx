import { redirect } from "next/navigation"

import { getCurrentUser } from "@/lib/auth"

import { CartoonSplashLogin } from "./cartoon-splash-login"

export const metadata = {
  title: "Sign in · RadStash",
}

export default async function LoginPage() {
  const user = await getCurrentUser()

  if (user) {
    redirect("/")
  }

  return (
    <main className="auth-layout lg:grid-cols-[5fr_7fr]">
      <CartoonSplashLogin />
    </main>
  )
}
