import type { Metadata } from "next"
import "./globals.css"
import { Archivo, Barlow_Condensed } from "next/font/google"
import { cn } from "@/lib/utils"
import { Providers } from "@/components/providers"
import { Footer } from "@/components/footer"
import { TVLoader } from "@/components/tv-loader"

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
})

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  variable: "--font-retro-display",
  weight: ["600", "700", "800", "900"],
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "RadStash",
    template: "%s",
  },
  description:
    "A collectibles catalog: see what your items are worth, keep ownership records, and find them fast.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("font-sans", archivo.variable, barlowCondensed.variable)}
    >
      <body className="bg-background text-foreground">
        <Providers>{children}</Providers>
        <Footer />
        <TVLoader />
      </body>
    </html>
  )
}
