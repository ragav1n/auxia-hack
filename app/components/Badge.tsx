import type React from "react"

interface BadgeProps {
  children: React.ReactNode
  variant?: "safe" | "at-risk" | "default"
  className?: string
}

const Badge: React.FC<BadgeProps> = ({ children, variant = "default", className = "" }) => {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"

  const variantClasses = {
    safe: "bg-green-100 text-green-800",
    "at-risk": "bg-red-100 text-red-800",
    default: "bg-gray-100 text-gray-800",
  }

  return <span className={`${baseClasses} ${variantClasses[variant]} ${className}`}>{children}</span>
}

export default Badge
