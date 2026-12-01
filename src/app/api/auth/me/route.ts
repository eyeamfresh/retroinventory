import { getData } from "@/lib/data"
import { listCollectibles } from "@/lib/collectibles"
import { verifyPassword } from "@/lib/password"

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: unknown
      password?: unknown
    }
    const email = String(body.email ?? "").trim().toLowerCase()
    const password = String(body.password ?? "")

    if (!email || !password) {
      return Response.json(
        { ok: false, error: "Email and password are required." },
        { status: 400, headers: CORS_HEADERS },
      )
    }

    const data = await getData()
    const user = await data.getUserByEmail(email)

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return Response.json(
        { ok: false, error: "Invalid email or password." },
        { status: 401, headers: CORS_HEADERS },
      )
    }

    const collectibles = await listCollectibles(user.id)

    return Response.json(
      {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
        collectibles,
      },
      { headers: CORS_HEADERS },
    )
  } catch {
    return Response.json(
      { ok: false, error: "The sign-in request could not be processed." },
      { status: 400, headers: CORS_HEADERS },
    )
  }
}
