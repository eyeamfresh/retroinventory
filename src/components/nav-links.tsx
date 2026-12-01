"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const links = [
  { href: "/", label: "Overview" },
  { href: "/collection", label: "Collection" },
  { href: "/collection/gallery", label: "Gallery" },
  { href: "/account", label: "Account" },
]

export function NavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname()
  const items = isAdmin ? [...links, { href: "/users", label: "Users" }] : links

  return (
    <nav className="shell-nav w-max">
      {items.map((item) => {
        const active =
          item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)

        return (
          <Link
            key={item.href}
            href={item.href}
            data-active={active}
            aria-current={active ? "page" : undefined}
            className={cn("shell-nav-link")}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
