"use client"

import Link from "next/link"

export function Footer() {
  return (
    <footer className="footer border-t border-black py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Site tree */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          <div>
            <h2 className="font-black text-xl uppercase mb-4">RetroVault</h2>
            <nav className="space-y-2">
              <Link href="/" className="hover:text-primary hover:underline">
                Overview
              </Link>
              <Link href="/collection" className="hover:text-primary hover:underline">
                Collection
              </Link>
              <Link href="/collection/gallery" className="hover:text-primary hover:underline">
                Gallery
              </Link>
              <Link href="/account" className="hover:text-primary hover:underline">
                Account
              </Link>
            </nav>
          </div>
          <div>
            <h2 className="font-black text-xl uppercase mb-4">Join</h2>
            <Link href="/signup" className="hover:text-primary hover:underline">
              Sign up
            </Link>
            <Link
              href="/collection/gallery"
              className="hover:text-primary hover:underline"
            >
              Newsletter
            </Link>
          </div>
          <div>
            <h2 className="font-black text-xl uppercase mb-4">Info</h2>
            <p className="text-sm">© 1982 RetroVault</p>
            <p className="text-sm">All rights reserved.</p>
          </div>
        </div>

        <div className="border-t border-black pt-8 text-sm text-center text-muted-foreground">
          © 1982 RetroVault. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
