import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto"

const KEY_LENGTH = 64
const PBKDF2_ITERATIONS = 25_000

/**
 * Password hashing.
 *
 * RetroVault runs on two runtimes: Node (self-hosted / `next dev`) and
 * Cloudflare Workers (workerd). workerd's `scryptSync` is not trustworthy —
 * it produced output that differs from Node's and, worse, verified incorrect
 * passwords — so new hashes use PBKDF2-SHA-256 via WebCrypto, which is
 * native and deterministic on BOTH runtimes.
 *
 * Stored formats:
 *   pbkdf2:sha256:<iterations>:<salt hex>:<hash hex>   (current)
 *   scrypt:<salt hex>:<hash hex>                       (legacy, local only)
 */

function constantTimeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) {
    return false
  }

  let diff = 0

  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }

  return diff === 0
}

async function pbkdf2Hex(
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  )

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: salt as BufferSource,
      iterations,
    },
    key,
    KEY_LENGTH * 8,
  )

  return new Uint8Array(bits)
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const hash = await pbkdf2Hex(password, salt, PBKDF2_ITERATIONS)

  return `pbkdf2:sha256:${PBKDF2_ITERATIONS}:${Buffer.from(salt).toString("hex")}:${Buffer.from(hash).toString("hex")}`
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split(":")

  if (parts[0] === "pbkdf2" && parts.length === 5) {
    const [, hashName, iterationsRaw, saltHex, hashHex] = parts
    const iterations = Number(iterationsRaw)

    if (
      hashName !== "sha256" ||
      !Number.isFinite(iterations) ||
      iterations < 1 ||
      !saltHex ||
      !hashHex
    ) {
      return false
    }

    try {
      const salt = Uint8Array.from(Buffer.from(saltHex, "hex"))
      const expected = Uint8Array.from(Buffer.from(hashHex, "hex"))
      const actual = await pbkdf2Hex(password, salt, iterations)

      return constantTimeEqual(actual, expected)
    } catch {
      return false
    }
  }

  if (parts[0] === "scrypt" && parts.length === 3) {
    // Legacy hashes created by the Node runtime. Verified with scrypt, which
    // is reliable on Node — these only exist in self-hosted file databases.
    const [, saltHex, hashHex] = parts

    if (!saltHex || !hashHex) {
      return false
    }

    try {
      const expected = Buffer.from(hashHex, "hex")
      const actual = scryptSync(password, saltHex, expected.length)

      return (
        expected.length === actual.length &&
        timingSafeEqual(new Uint8Array(expected), new Uint8Array(actual))
      )
    } catch {
      return false
    }
  }

  return false
}
