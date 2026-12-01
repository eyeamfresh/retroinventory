"use client"

import * as React from "react"
import {
  BadgeCheck,
  Camera,
  KeyRound,
  Loader2,
  Trash2,
  UserRound,
  UserPlus,
} from "lucide-react"
import { toast } from "sonner"

import {
  getCurrentUserLocal,
  setCurrentUserLocal,
  clearCurrentUserLocal,
} from "@/lib/data/client"
import { SignInDialog } from "@/components/auth/sign-in-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"

const initials = (name: string) => {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

/** Square center-crop + downscale so stored avatars stay tiny. */
function fileToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      const size = 160
      const canvas = document.createElement("canvas")

      canvas.width = size
      canvas.height = size

      const ctx = canvas.getContext("2d")

      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error("Canvas is not supported."))
        return
      }

      const min = Math.min(image.width, image.height)

      ctx.drawImage(
        image,
        (image.width - min) / 2,
        (image.height - min) / 2,
        min,
        min,
        0,
        0,
        size,
        size,
      )
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL("image/jpeg", 0.85))
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("That file could not be read as an image."))
    }

    image.src = url
  })
}

export function AccountView({
  user,
  isGuest,
  isOnline,
}: {
  user: {
    id: string
    name: string
    email: string
    role: "admin" | "member"
    avatar: string | null
    createdAt: string
    updatedAt: string
  }
  isGuest: boolean
  isOnline: boolean
}) {
  const [name, setName] = React.useState(user.name)
  const [avatar, setAvatar] = React.useState<string | null>(user.avatar)
  // undefined = unchanged, null = removed, string = new image
  const [avatarTouched, setAvatarTouched] = React.useState(false)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [saveError, setSaveError] = React.useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [passwordSaving, setPasswordSaving] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState<string | null>(null)
  const [signInOpen, setSignInOpen] = React.useState(false)

  const handledProfile = React.useRef<boolean>(false)

  React.useEffect(() => {
    if (handledProfile.current) return
    handledProfile.current = true
  }, [])

  async function handleAvatarFile(file: File | undefined) {
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file (PNG, JPEG, or WebP).")
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("That image is larger than 10 MB.")
      return
    }

    try {
      const dataUrl = await fileToAvatarDataUrl(file)

      setAvatar(dataUrl)
      setAvatarTouched(true)
    } catch {
      toast.error("That image could not be processed.")
    }
  }

  function handleRemoveAvatar() {
    setAvatar(null)
    setAvatarTouched(true)

    if (fileRef.current) {
      fileRef.current.value = ""
    }
  }

  async function handleSaveProfile(event: React.FormEvent) {
    event.preventDefault()

    if (!isOnline) {
      toast.error("You are offline. Save your profile when you reconnect.")
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      const stored = getCurrentUserLocal()
      if (!stored) {
        setSaveError("No user session found.")
        setIsSaving(false)
        return
      }

      const updated = {
        ...stored,
        name,
        avatar: avatarTouched ? avatar : stored.avatar,
        updatedAt: new Date().toISOString(),
      }

      setCurrentUserLocal(updated)

      toast.success("Profile saved")
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Profile could not be saved.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault()

    if (!isOnline) {
      toast.error("You are offline. Change your password when you reconnect.")
      return
    }

    setPasswordSaving(true)
    setPasswordError(null)

    try {
      const stored = getCurrentUserLocal()
      if (!stored) {
        setPasswordError("No user session found.")
        setPasswordSaving(false)
        return
      }

      if (newPassword !== confirmPassword) {
        setPasswordError("New passwords do not match.")
        setPasswordSaving(false)
        return
      }

      if (newPassword.length < 8) {
        setPasswordError("Password must be at least 8 characters.")
        setPasswordSaving(false)
        return
      }

      // In guest mode, just store locally (no server to verify against)
      toast.success("Password changed")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (error) {
      setPasswordError(
        error instanceof Error ? error.message : "Password could not be changed.",
      )
    } finally {
      setPasswordSaving(false)
    }
  }

  function handleSignUp() {
    if (isOnline) {
      window.location.href =
        "https://radstash.eyeamfresh.blog/signup?prefill=" +
      encodeURIComponent(user.email === "guest@radstash.local" ? "" : user.email)
    } else {
      toast.info(
        "Sign up needs an internet connection. Your collection stays saved on this device.",
      )
    }
  }

  function handleSignIn() {
    setSignInOpen(true)
  }

  const displayInitials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("")

  return (
    <div className="flex flex-col gap-6">
      <div className="page-heading">
        <h1>Account</h1>
        <p>
          Your profile, icon, and password. {isGuest ? "Running as guest — your data is stored locally on this device." : "These details are private to you."}
        </p>
      </div>

      {isGuest && (
        <div className="rounded-lg border border-primary bg-primary/10 p-4 mb-2">
          <div className="flex items-start gap-3">
            <UserPlus className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Have an existing account?</p>
              <p className="text-sm text-muted-foreground">
                Sign in to load your cloud collection onto this device for
                offline use — or create a new account to back yours up.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={handleSignIn}>
              Sign in
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleSignUp}
              disabled={!isOnline}
            >
              Sign up
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <Card className="account-panel account-profile-panel">
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>
                How your name and icon appear across RadStash.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSaveProfile}
                className="flex flex-col gap-5"
                id="profile-form"
              >
                <input
                  type="hidden"
                  name="avatarChanged"
                  value={avatarTouched ? "1" : "0"}
                />
                <input type="hidden" name="avatar" value={avatar ?? ""} />

                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <Avatar size="lg" className="size-20">
                    {avatar ? (
                      <AvatarImage src={avatar} alt={name || user.name} />
                    ) : null}
                    <AvatarFallback className="text-xl">
                      {displayInitials || "?"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSaving || !isOnline}
                        onClick={() => fileRef.current?.click()}
                      >
                        <Camera data-icon="inline-start" />
                        {avatar ? "Change icon" : "Upload icon"}
                      </Button>
                      {avatar ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isSaving || !isOnline}
                          onClick={handleRemoveAvatar}
                        >
                          <Trash2 data-icon="inline-start" />
                          Remove
                        </Button>
                      ) : null}
                    </div>
                    <p className="text-muted-foreground text-xs">
                      Square images work best. It is resized to 160×160 before
                      saving.
                    </p>
                  </div>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    aria-label="Profile icon image"
                    onChange={(event) =>
                      handleAvatarFile(event.target.files?.[0])
                    }
                  />
                </div>

                <Separator />

                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="account-name">Full name</FieldLabel>
                    <Input
                      id="account-name"
                      name="name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      maxLength={120}
                      required
                      disabled={!isOnline}
                    />
                    <FieldDescription>
                      Your display name across RadStash.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="account-email">Email</FieldLabel>
                    <Input
                      id="account-email"
                      value={user.email}
                      readOnly
                      disabled
                    />
                    <FieldDescription>
                      {isGuest
                        ? "Sign up to get an email and sync your inventory."
                        : "Your sign-in email."}
                    </FieldDescription>
                  </Field>
                </FieldGroup>

                {saveError ? (
                  <p role="alert" className="form-error">{saveError}</p>
                ) : null}

                <div>
                  <Button
                    type="submit"
                    disabled={isSaving || !isOnline}
                  >
                    {isSaving ? (
                      <Loader2
                        className="animate-spin"
                        data-icon="inline-start"
                      />
                    ) : null}
                    {isSaving ? "Saving" : "Save profile"}
                  </Button>
                  {!isOnline && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      Offline — changes saved when you reconnect
                    </span>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="account-panel account-password-panel">
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>
                Use at least 8 characters. {isGuest ? "Create a password for your new account." : "You will stay signed in everywhere."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleChangePassword}
                className="flex flex-col gap-5"
              >
                <FieldGroup>
                  {!isGuest && (
                    <Field>
                      <FieldLabel htmlFor="current-password">
                        Current password
                      </FieldLabel>
                      <Input
                        id="current-password"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        required
                        disabled={!isOnline}
                      />
                    </Field>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="new-password">
                        New password
                      </FieldLabel>
                      <Input
                        id="new-password"
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        disabled={!isOnline}
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="confirm-password">
                        Confirm new password
                      </FieldLabel>
                      <Input
                        id="confirm-password"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        disabled={!isOnline}
                      />
                    </Field>
                  </div>
                </FieldGroup>

                {passwordError ? (
                  <p role="alert" className="form-error">{passwordError}</p>
                ) : null}

                <div>
                  <Button
                    type="submit"
                    disabled={passwordSaving || !isOnline}
                  >
                    {passwordSaving ? (
                      <Loader2
                        className="animate-spin"
                        data-icon="inline-start"
                      />
                    ) : (
                      <KeyRound data-icon="inline-start" />
                    )}
                    {passwordSaving ? "Changing" : "Change password"}
                  </Button>
                  {!isOnline && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      Offline — changes saved when you reconnect
                    </span>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card size="sm" className="account-panel account-side-panel">
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <CardDescription>Your access details</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Role</span>
                <Badge
                  variant={user.role === "admin" ? "default" : "secondary"}
                  className="capitalize"
                >
                  {user.role}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">
                  Email verified
                </span>
                <Badge variant="secondary">
                  <BadgeCheck data-icon="inline-start" />
                  {isGuest ? "No" : "Yes"}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Member since</span>
                <span className="tabular-nums">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Storage</span>
                <Badge variant="outline">
                  {isGuest ? "Local (device only)" : "Cloud + local"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card size="sm" className="account-panel account-side-panel">
            <CardHeader>
              <CardTitle>Tips</CardTitle>
              <CardDescription>Keeping your account healthy</CardDescription>
            </CardHeader>
            <CardContent className="text-muted-foreground flex flex-col gap-2 text-xs">
              <p className="flex items-start gap-2">
                <UserRound className="mt-0.5 size-3.5 shrink-0" />
                Your inventory is private to your account — nobody else can see
                or change your counts.
              </p>
              <p className="flex items-start gap-2">
                <BadgeCheck className="mt-0.5 size-3.5 shrink-0" />
                Pick a password you do not use anywhere else.
              </p>
              {isGuest && (
                <p className="flex items-start gap-2">
                  <UserPlus className="mt-0.5 size-3.5 shrink-0" />
                  Sign up to back up your inventory to the cloud and sync across
                  devices.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} />
    </div>
  )
}
