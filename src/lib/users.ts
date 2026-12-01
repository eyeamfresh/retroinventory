import "server-only"

import { getData } from "./data"

/** All verified accounts, oldest first. */
export async function listUsers() {
  const data = await getData()

  return data.listUsers()
}
