import type React from "react"
interface BadgeProps {
  variant: "safe" | "at-risk" | "default"
  children: React.ReactNode
}

const Badge: React.FC<BadgeProps> = ({ variant, children }) => {
  const variants = {
    safe: "bg-green-100 text-green-800",
    "at-risk": "bg-red-100 text-red-800",
    default: "bg-gray-100 text-gray-800",
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variants[variant]}`}>
      {children}
    </span>
  )
}

export default Badge
