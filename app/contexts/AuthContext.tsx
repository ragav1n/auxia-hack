"use client"

import type React from "react"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import api from "../lib/api"
import type { User } from "../lib/types"
import toast from "react-hot-toast"

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  logout: () => Promise<void>
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const refreshMe = async () => {
    try {
      const response = await api.get("/auth/me")
      setUser(response.data)
    } catch (error) {
      setUser(null)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      await api.post("/auth/login", { email, password })
      await refreshMe()
      toast.success("Login successful!")
    } catch (error) {
      throw error
    }
  }

  const register = async (email: string, password: string, name: string) => {
    try {
      await api.post("/auth/register", { email, password, name })
      await refreshMe()
      toast.success("Registration successful!")
    } catch (error) {
      throw error
    }
  }

  const logout = async () => {
    try {
      await api.post("/auth/logout")
      setUser(null)
      toast.success("Logged out successfully")
      router.push("/login")
    } catch (error) {
      // Even if logout fails, clear user state
      setUser(null)
      router.push("/login")
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      await refreshMe()
      setLoading(false)
    }
    initAuth()
  }, [])

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    refreshMe,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
