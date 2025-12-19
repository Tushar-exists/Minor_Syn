import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { SocketProvider } from '@/contexts/SocketContext'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryProvider } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'SYNAPSE - AI-Powered Organizational Intelligence',
  description: 'SYNAPSE - Organizational analytics and collaboration platform by TUSHAR',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <ReactQueryProvider>
          <SocketProvider>
            {children}
          </SocketProvider>
        </ReactQueryProvider>
      </body>
    </html>
  )
}

