"use client"

import type React from "react"
import { AlertCircle, RefreshCw } from "lucide-react"

interface ErrorBannerProps {
  message: string
  onRetry?: () => void
}

const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry }) => {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-center">
        <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
        <p className="text-red-800 text-sm flex-1">{message}</p>
        {onRetry && (
          <button
            onClick={onRetry}
            className="ml-4 inline-flex items-center px-3 py-1 border border-red-300 rounded-md text-sm text-red-700 bg-red-100 hover:bg-red-200 transition-colors"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            Retry
          </button>
        )}
      </div>
    </div>
  )
}

export default ErrorBanner
