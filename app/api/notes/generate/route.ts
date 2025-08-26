import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { MongoClient } from "mongodb"
import llmService from "../../../lib/llmService"

interface JWTPayload {
  userId: string
  email: string
  role: string
}

let client: MongoClient | null = null

async function connectToMongoDB() {
  if (!client) {
    const uri = process.env.MONGODB_URI
    if (!uri) {
      throw new Error("MONGODB_URI environment variable not set")
    }
    client = new MongoClient(uri)
    await client.connect()
  }
  return client
}

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Starting notes generation...")

    // Verify authentication
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      console.error("[v0] JWT_SECRET not configured")
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
    }

    let decoded: JWTPayload
    try {
      decoded = jwt.verify(token, jwtSecret) as JWTPayload
      console.log("[v0] Authenticated user:", decoded.userId)
    } catch (error) {
      console.error("[v0] JWT verification failed:", error)
      return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
    }

    // Parse form data
    const formData = await request.formData()
    const files = formData.getAll("files") as File[]

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 })
    }

    console.log("[v0] Processing", files.length, "files...")
    console.log(
      "[v0] File details:",
      files.map((f) => ({ name: f.name, type: f.type, size: f.size })),
    )

    console.log("[v0] Checking OpenAI connection...")
    console.log("[v0] OpenAI Model:", process.env.OPENAI_MODEL)

    let isLLMConnected
    try {
      isLLMConnected = await llmService.checkConnection()
      console.log("[v0] OpenAI connection status:", isLLMConnected)
    } catch (error) {
      console.error("[v0] OpenAI connection check failed:", error)
      return NextResponse.json(
        {
          error: "Failed to check AI service connection",
          details: error instanceof Error ? error.message : "Unknown connection error",
        },
        { status: 503 },
      )
    }

    if (!isLLMConnected) {
      console.error("[v0] OpenAI service not available")
      return NextResponse.json(
        {
          error: "OpenAI service unavailable. Please check your API key configuration.",
        },
        { status: 503 },
      )
    }

    let generatedNotes
    const processedFileInfo = []

    try {
      console.log("[v0] Generating notes with OpenAI...")

      // Process each file directly with OpenAI
      for (const file of files) {
        console.log(`[v0] Processing file: ${file.name}`)

        const notes = await llmService.generateNotes({
          file: file,
          fileName: file.name,
        })

        if (generatedNotes) {
          generatedNotes += `\n\n---\n\n${notes}`
        } else {
          generatedNotes = notes
        }

        processedFileInfo.push({
          name: file.name,
          type: file.type,
          size: file.size,
        })
      }

      console.log("[v0] Notes generated successfully, length:", generatedNotes?.length || 0)
    } catch (error) {
      console.error("[v0] Note generation failed:", error)
      return NextResponse.json(
        {
          error: "AI note generation failed",
          details: error instanceof Error ? error.message : "Unknown AI error",
        },
        { status: 500 },
      )
    }

    if (!generatedNotes || !generatedNotes.trim()) {
      return NextResponse.json({ error: "No notes generated from files" }, { status: 400 })
    }

    // Connect to MongoDB and save the generation session
    let mongoClient, result
    try {
      mongoClient = await connectToMongoDB()
      const db = mongoClient.db(process.env.MONGODB_DB_NAME || "faculty_feedback")
      const notesCollection = db.collection("notes_sessions")

      const sessionData = {
        student_id: decoded.userId,
        source_files: processedFileInfo,
        generated_notes: generatedNotes,
        created_at: new Date(),
        status: "generated",
      }

      result = await notesCollection.insertOne(sessionData)
      console.log("[v0] Session saved to MongoDB:", result.insertedId)
    } catch (error) {
      console.error("[v0] MongoDB operation failed:", error)
      return NextResponse.json(
        {
          error: "Database operation failed",
          details: error instanceof Error ? error.message : "Unknown database error",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      notes: generatedNotes,
      sessionId: result.insertedId,
      filesProcessed: processedFileInfo.length,
    })
  } catch (error) {
    console.error("[v0] Unexpected error in notes generation:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
    const errorStack = error instanceof Error ? error.stack : undefined

    return NextResponse.json(
      {
        error: "Failed to generate notes",
        details: errorMessage,
        stack: process.env.NODE_ENV === "development" ? errorStack : undefined,
      },
      { status: 500 },
    )
  }
}
