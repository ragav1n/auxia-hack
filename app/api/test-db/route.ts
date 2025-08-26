import { NextResponse } from "next/server"
import { MongoClient } from "mongodb"

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017"
const DB_NAME = process.env.MONGODB_DB_NAME || "faculty_feedback"

export async function GET() {
  try {
    console.log("[v0] Testing MongoDB connection...")
    console.log("[v0] URI (masked):", MONGODB_URI.replace(/\/\/.*@/, "//***:***@"))
    console.log("[v0] Database name:", DB_NAME)

    const client = new MongoClient(MONGODB_URI)
    await client.connect()
    console.log("[v0] MongoDB connected successfully")

    const db = client.db(DB_NAME)
    const collections = await db.listCollections().toArray()
    console.log(
      "[v0] Available collections:",
      collections.map((c) => c.name),
    )

    await client.close()

    return NextResponse.json({
      success: true,
      database: DB_NAME,
      collections: collections.map((c) => c.name),
      message: "MongoDB connection successful",
    })
  } catch (error) {
    console.error("[v0] MongoDB connection test failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        details: "MongoDB connection failed",
      },
      { status: 500 },
    )
  }
}
