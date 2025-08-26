import type React from "react"
import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { BrowserRouter } from "react-router-dom"
import ProtectedRoute from "../components/ProtectedRoute"
import { useAuth } from "../contexts/AuthContext"

// Mock the useAuth hook
vi.mock("../contexts/AuthContext")
const mockedUseAuth = vi.mocked(useAuth)

const TestComponent = () => <div>Protected Content</div>

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>)
}

describe("ProtectedRoute", () => {
  it("should show loader when loading", () => {
    mockedUseAuth.mockReturnValue({
      user: null,
      loading: true,
      login: vi.fn(),
      logout: vi.fn(),
      refreshMe: vi.fn(),
    })

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>,
    )

    expect(screen.getByText("Loading...")).toBeInTheDocument()
  })

  it("should render children when user is authenticated", () => {
    mockedUseAuth.mockReturnValue({
      user: { userId: "1", role: "student", name: "John Doe", email: "john@example.com" },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      refreshMe: vi.fn(),
    })

    renderWithRouter(
      <ProtectedRoute>
        <TestComponent />
      </ProtectedRoute>,
    )

    expect(screen.getByText("Protected Content")).toBeInTheDocument()
  })
})
