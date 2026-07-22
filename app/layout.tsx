// oxlint-disable react/only-export-components
import type { ReactNode } from 'react'
import '../src/index.css'
import '../src/App.css'

export const metadata = {
  title: 'DreamLab AI Catering OS',
  description: 'AI-native catering operations workspace for luxury aviation and hospitality teams.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
