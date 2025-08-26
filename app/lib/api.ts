import axios from "axios"
import toast from "react-hot-toast"

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "/api",
  withCredentials: true,
})

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Only redirect if we're not already on the login page
      if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
        // Use Next.js router for navigation instead of window.location
        import("next/navigation")
          .then(({ redirect }) => {
            redirect("/login")
          })
          .catch(() => {
            // Fallback to window.location if Next.js navigation fails
            window.location.href = "/login"
          })
      }
    } else if (error.response?.status >= 500) {
      toast.error("Server error. Please try again later.")
    } else if (error.response?.data?.message) {
      toast.error(error.response.data.message)
    } else {
      toast.error("An unexpected error occurred")
    }

    return Promise.reject(error)
  },
)

export default api
