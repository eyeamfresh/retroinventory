import { requireAdmin } from "@/lib/auth"
import { listUsers } from "@/lib/users"
import { listPendingUsers } from "@/lib/verification"

import { UsersView } from "./users-view"
import { Banner } from "@/components/banner"

export const metadata = {
  title: "Users · RadStash",
}

export default async function UsersPage() {
  const user = await requireAdmin()
  const [users, pending] = await Promise.all([listUsers(), listPendingUsers()])

  return (
    <>
      <Banner
        title="Users"
        subtitle={`${users.length} verified account${users.length === 1 ? "" : "s"} · ${pending.length} pending invite${pending.length === 1 ? "" : "s"}`}
      />
      <UsersView
        users={users}
        pending={pending}
        currentUserId={user.id}
      />
    </>
  )
}
