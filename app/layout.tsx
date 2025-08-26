import type React from "react"
import { AuthProvider } from "./contexts/AuthContext"
import LayoutContent from "./clientLayout"
import { Toaster } from "react-hot-toast"
import "./globals.css"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <LayoutContent>{children}</LayoutContent>
          <Toaster position="top-right" />
        </AuthProvider>
      </body>
    </html>
  )
}
