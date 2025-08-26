"use client"

import type React from "react"

import { AlertCircle } from "lucide-react"

interface ErrorBannerProps {
  message: string
  onRetry?: () => void
}

const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-center">
        <AlertCircle className="h-5 w-5 text-red-400 mr-3" />
        <div className="flex-1">
          <p className="text-sm text-red-800">{message}</p>
        </div>
        {onRetry && (
          <button onClick={onRetry} className="ml-3 text-sm text-red-600 hover:text-red-800 font-medium">
            Retry
          </button>
        )}
      </div>
    </div>
  )
}

export default ErrorBanner
