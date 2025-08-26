import { type NextRequest, NextResponse } from "next/server"
import { MongoClient } from "mongodb"
import jwt from "jsonwebtoken"

interface JWTPayload {
  userId: string
  email: string
  role: string
}

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] Fetching feedback history...")

    // Get JWT token from cookies
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      console.log("[v0] No auth token found")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Verify JWT token
    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      console.log("[v0] JWT_SECRET not configured")
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
    }

    const decoded = jwt.verify(token, jwtSecret) as JWTPayload
    console.log("[v0] Authenticated user:", decoded.userId)

    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI
    const dbName = process.env.MONGODB_DB_NAME

    if (!mongoUri || !dbName) {
      console.log("[v0] MongoDB environment variables not set")
      return NextResponse.json({ error: "Database configuration error" }, { status: 500 })
    }

    const client = new MongoClient(mongoUri)
    await client.connect()
    console.log("[v0] Connected to MongoDB")

    const db = client.db(dbName)
    const feedbackCollection = db.collection("feedback")

    // Fetch user's feedback history (most recent first)
    const feedbackHistory = await feedbackCollection
      .find({ student_id: decoded.userId })
      .sort({ submitted_at: -1 })
      .limit(5)
      .toArray()

    await client.close()
    console.log("[v0] Found", feedbackHistory.length, "feedback records")

    return NextResponse.json({
      success: true,
      data: feedbackHistory,
    })
  } catch (error) {
    console.error("[v0] Error fetching feedback history:", error)
    return NextResponse.json({ error: "Failed to fetch feedback history" }, { status: 500 })
  }
}
