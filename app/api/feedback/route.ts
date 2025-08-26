import { type NextRequest, NextResponse } from "next/server"
import { MongoClient } from "mongodb"
import jwt from "jsonwebtoken"

interface JWTPayload {
  userId: string
  email: string
  role: string
  iat: number
  exp: number
}

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017"
const DB_NAME = process.env.MONGODB_DB_NAME || "faculty_feedback"

let client: MongoClient | null = null

async function getMongoClient() {
  if (!client) {
    client = new MongoClient(MONGODB_URI)
    await client.connect()
  }
  return client
}

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Feedback submission started")
    console.log("[v0] Environment check - MONGODB_URI:", process.env.MONGODB_URI ? "SET" : "NOT SET")
    console.log("[v0] Environment check - MONGODB_DB_NAME:", process.env.MONGODB_DB_NAME || "NOT SET")
    console.log("[v0] Environment check - JWT_SECRET:", process.env.JWT_SECRET ? "SET" : "NOT SET")

    if (process.env.MONGODB_URI) {
      console.log("[v0] MongoDB URI format check:", process.env.MONGODB_URI.startsWith("mongodb"))
    }

    // Get user from JWT token
    const token = request.cookies.get("auth-token")?.value
    console.log("[v0] Token found:", !!token)

    if (!token) {
      console.log("[v0] No auth token found")
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!process.env.JWT_SECRET) {
      console.log("[v0] JWT_SECRET not configured")
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
    }

    let decoded: JWTPayload
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload
      console.log("[v0] JWT decoded successfully, userId:", decoded.userId)
    } catch (jwtError) {
      console.log("[v0] JWT verification failed:", jwtError)
      return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
    }

    const userId = decoded.userId
    const feedbackData = await request.json()
    console.log("[v0] Feedback data received:", Object.keys(feedbackData))

    if (!process.env.MONGODB_URI) {
      console.log("[v0] MONGODB_URI not configured")
      return NextResponse.json({ error: "Database configuration error" }, { status: 500 })
    }

    console.log("[v0] MongoDB URI (masked):", process.env.MONGODB_URI.replace(/\/\/.*@/, "//***:***@"))
    console.log("[v0] Database name:", DB_NAME)

    // Add metadata
    const feedback = {
      ...feedbackData,
      student_id: userId,
      submitted_at: new Date(),
      academic_year: new Date().getFullYear(),
    }

    console.log("[v0] Connecting to MongoDB...")
    try {
      const mongoClient = new MongoClient(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000, // 10 second timeout
      })

      await mongoClient.connect()
      console.log("[v0] MongoDB client connected successfully")

      const db = mongoClient.db(DB_NAME)
      console.log("[v0] Database selected:", DB_NAME)

      const collection = db.collection("feedback")
      console.log("[v0] Collection selected: feedback")

      console.log("[v0] Inserting feedback into database...")
      const result = await collection.insertOne(feedback)
      console.log("[v0] Feedback saved successfully with ID:", result.insertedId)

      await mongoClient.close()

      return NextResponse.json({
        success: true,
        feedbackId: result.insertedId,
      })
    } catch (mongoError) {
      console.error("[v0] MongoDB operation failed:", mongoError)
      return NextResponse.json(
        {
          error: "Database operation failed",
          details: mongoError instanceof Error ? mongoError.message : "Unknown database error",
        },
        { status: 500 },
      )
    }
  } catch (error) {
    console.error("[v0] Error saving feedback:", error)
    return NextResponse.json(
      {
        error: "Failed to save feedback",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get user from JWT token
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload
    const userId = decoded.userId

    // Get user's feedback from MongoDB
    const mongoClient = await getMongoClient()
    const db = mongoClient.db(DB_NAME)
    const collection = db.collection("feedback")

    const feedback = await collection.find({ student_id: userId }).sort({ submitted_at: -1 }).limit(10).toArray()

    return NextResponse.json(feedback)
  } catch (error) {
    console.error("Error fetching feedback:", error)
    return NextResponse.json({ error: "Failed to fetch feedback" }, { status: 500 })
  }
}
