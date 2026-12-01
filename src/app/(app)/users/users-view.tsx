"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Loader2, Mail, Trash2, UserPlus } from "lucide-react"
import { toast } from "sonner"

import {
  cancelInviteAction,
  inviteUser,
  removeUserAction,
  resendInviteAction,
  type InviteState,
  type UserActionResult,
} from "./actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { UserRow } from "@/lib/data"
import type { PendingUser } from "@/lib/verification"

const initialState: InviteState = {}

export function UsersView({
  users,
  pending,
  currentUserId,
}: {
  users: UserRow[]
  pending: PendingUser[]
  currentUserId: string
}) {
  const router = useRouter()
  const [inviteState, inviteAction, isInviting] = React.useActionState(
    inviteUser,
    initialState,
  )
  const [verifyUrl, setVerifyUrl] = React.useState<string | null>(null)
  const [isWorking, startWork] = React.useTransition()

  function runAction(
    action: (formData: FormData) => Promise<UserActionResult>,
    id: string,
    successMessage: string,
  ) {
    startWork(async () => {
      const formData = new FormData()
      formData.set("id", id)
      const result = await action(formData)

      if (!result.ok) {
        toast.error(result.error ?? "The action could not be completed.")
        return
      }

      if (result.verifyUrl) setVerifyUrl(result.verifyUrl)
      toast.success(successMessage)
      router.refresh()
    })
  }

  const inviteLink = inviteState.verifyUrl ?? verifyUrl

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Invite a user</CardTitle>
          <CardDescription>
            Create a pending account and send its verification link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={inviteAction} className="grid gap-4 md:grid-cols-[1fr_1fr_180px_auto] md:items-end">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="invite-name">Name</FieldLabel>
                <Input id="invite-name" name="name" placeholder="Collector name" required />
              </Field>
            </FieldGroup>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="invite-email">Email</FieldLabel>
                <Input id="invite-email" name="email" type="email" placeholder="you@example.com" required />
              </Field>
            </FieldGroup>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="invite-role">Role</FieldLabel>
                <Select name="role" defaultValue="member">
                  <SelectTrigger id="invite-role" aria-label="Role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>
            <Button type="submit" disabled={isInviting}>
              {isInviting ? (
                <Loader2 className="animate-spin" data-icon="inline-start" />
              ) : (
                <UserPlus data-icon="inline-start" />
              )}
              Invite
            </Button>
          </form>
          {inviteState.error && !inviteState.ok ? (
            <p role="alert" className="form-error mt-4">{inviteState.error}</p>
          ) : null}
          {inviteState.ok || inviteLink ? (
            <div className="form-success mt-4">
              <Mail data-icon="inline-start" />
              <span>
                {inviteState.delivered
                  ? "Invitation email sent."
                  : "Invite created. Email is not configured, so share the verification link."}
              </span>
            </div>
          ) : null}
          {inviteLink ? (
            <p className="code-block mt-3 break-all">
              <a href={inviteLink} className="underline">{inviteLink}</a>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Verified accounts</CardTitle>
          <CardDescription>{users.length} active user accounts.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-bold">{user.name}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell><Badge variant="secondary">{user.role}</Badge></TableCell>
                  <TableCell>{user.createdAt.slice(0, 10)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={isWorking || user.id === currentUserId}
                      onClick={() => {
                        if (window.confirm(`Delete ${user.name}'s account?`)) {
                          runAction(removeUserAction, user.id, `${user.name} removed`)
                        }
                      }}
                    >
                      <Trash2 data-icon="inline-start" />
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pending invites</CardTitle>
          <CardDescription>{pending.length} invitations awaiting verification.</CardDescription>
        </CardHeader>
        <CardContent>
          {pending.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending invites.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((invite) => (
                  <TableRow key={invite.id}>
                    <TableCell className="font-bold">{invite.name}</TableCell>
                    <TableCell>{invite.email}</TableCell>
                    <TableCell><Badge variant="outline">{invite.role}</Badge></TableCell>
                    <TableCell>{invite.expired ? "Expired" : `Expires ${invite.expiresAt.slice(0, 10)}`}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => runAction(resendInviteAction, invite.id, "Invite refreshed")}
                        >
                          Resend
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={isWorking}
                          onClick={() => runAction(cancelInviteAction, invite.id, "Invite cancelled")}
                        >
                          Cancel
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
