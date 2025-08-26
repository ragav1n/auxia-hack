import type React from "react"

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string
  error?: string
}

export const Input: React.FC<InputProps> = ({ className = "", error, ...props }) => {
  const baseClasses =
    "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
  const errorClasses = error ? "border-red-300 focus:ring-red-500 focus:border-red-500" : ""

  return (
    <div>
      <input className={`${baseClasses} ${errorClasses} ${className}`} {...props} />
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default Input
