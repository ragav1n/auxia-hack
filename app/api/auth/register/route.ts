import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { createUser } from "../../../lib/userStorage"

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key"

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = await request.json()

    const newUser = await createUser(name, email, password)

    // Create JWT token
    const token = jwt.sign({ userId: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, {
      expiresIn: "7d",
    })

    // Create response with user data
    const response = NextResponse.json({
      userId: newUser.id,
      role: newUser.role,
      name: newUser.name,
      email: newUser.email,
    })

    // Set httpOnly cookie
    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
    })

    return response
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Internal server error" }, { status: 400 })
  }
}
