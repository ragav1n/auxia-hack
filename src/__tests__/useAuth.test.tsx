"use client"

import type React from "react"

import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useAuth, AuthProvider } from "../contexts/AuthContext"
import api from "../utils/api"

// Mock the API
vi.mock("../utils/api")
const mockedApi = vi.mocked(api)

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

const wrapper = ({ children }: { children: React.ReactNode }) => <AuthProvider>{children}</AuthProvider>

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("should initialize with loading state", () => {
    mockedApi.get.mockResolvedValue({ data: null })

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.loading).toBe(true)
    expect(result.current.user).toBe(null)
  })

  it("should login successfully", async () => {
    const mockUser = { userId: "1", role: "student", name: "John Doe", email: "john@example.com" }

    mockedApi.post.mockResolvedValue({ data: mockUser })
    mockedApi.get.mockResolvedValue({ data: mockUser })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.login("john@example.com", "password")
    })

    expect(mockedApi.post).toHaveBeenCalledWith("/auth/login", {
      email: "john@example.com",
      password: "password",
    })
    expect(result.current.user).toEqual(mockUser)
  })

  it("should logout successfully", async () => {
    mockedApi.post.mockResolvedValue({})
    mockedApi.get.mockResolvedValue({ data: null })

    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.logout()
    })

    expect(mockedApi.post).toHaveBeenCalledWith("/auth/logout")
    expect(result.current.user).toBe(null)
  })
})
