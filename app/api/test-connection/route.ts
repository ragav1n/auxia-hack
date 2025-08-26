import { NextResponse } from "next/server"
import { MongoClient } from "mongodb"

export async function GET() {
  try {
    console.log("[v0] Testing MongoDB connection...")
    console.log("[v0] MONGODB_URI exists:", !!process.env.MONGODB_URI)
    console.log("[v0] MONGODB_DB_NAME:", process.env.MONGODB_DB_NAME)

    if (!process.env.MONGODB_URI) {
      return NextResponse.json({
        error: "MONGODB_URI environment variable not set",
        success: false,
      })
    }

    const client = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000, // 5 second timeout
    })

    await client.connect()
    console.log("[v0] MongoDB connected successfully")

    const db = client.db(process.env.MONGODB_DB_NAME || "faculty_feedback")

    // Test database access
    const collections = await db.listCollections().toArray()
    console.log(
      "[v0] Available collections:",
      collections.map((c) => c.name),
    )

    await client.close()

    return NextResponse.json({
      success: true,
      message: "MongoDB connection successful",
      database: process.env.MONGODB_DB_NAME || "faculty_feedback",
      collections: collections.map((c) => c.name),
    })
  } catch (error) {
    console.error("[v0] MongoDB connection test failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: "MongoDB connection failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
