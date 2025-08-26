import { type NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import { MongoClient } from "mongodb"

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

// GET - Fetch user's notes
export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
    }

    let decoded: JWTPayload
    try {
      decoded = jwt.verify(token, jwtSecret) as JWTPayload
    } catch (error) {
      return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
    }

    // Connect to MongoDB
    const mongoClient = await connectToMongoDB()
    const db = mongoClient.db(process.env.MONGODB_DB_NAME || "faculty_feedback")
    const notesCollection = db.collection("notes_sessions")

    // Fetch user's notes
    const notes = await notesCollection
      .find({ student_id: decoded.userId })
      .sort({ created_at: -1 })
      .limit(20)
      .toArray()

    const transformedNotes = notes.map((note) => ({
      _id: note._id.toString(),
      title: note.title || "Untitled Note",
      content: note.content || "",
      createdAt: note.created_at || new Date(),
      sourceFiles: note.source_files || [],
    }))

    return NextResponse.json({ success: true, data: transformedNotes })
  } catch (error) {
    console.error("Error fetching notes:", error)
    return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 })
  }
}

// POST - Save generated notes
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get("auth-token")?.value
    if (!token) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    const jwtSecret = process.env.JWT_SECRET
    if (!jwtSecret) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 })
    }

    let decoded: JWTPayload
    try {
      decoded = jwt.verify(token, jwtSecret) as JWTPayload
    } catch (error) {
      return NextResponse.json({ error: "Invalid authentication token" }, { status: 401 })
    }

    // Parse request body
    const body = await request.json()
    const { title, content, source_files, tags, course_id } = body

    if (!title || !content) {
      return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
    }

    // Connect to MongoDB
    const mongoClient = await connectToMongoDB()
    const db = mongoClient.db(process.env.MONGODB_DB_NAME || "faculty_feedback")
    const notesCollection = db.collection("notes_sessions")

    // Save note
    const noteData = {
      student_id: decoded.userId,
      title: title.trim(),
      content: content.trim(),
      source_files: source_files || [],
      tags: tags || [],
      course_id: course_id || null,
      created_at: new Date(),
      updated_at: new Date(),
      status: "saved",
    }

    const result = await notesCollection.insertOne(noteData)

    return NextResponse.json({
      success: true,
      noteId: result.insertedId,
      message: "Note saved successfully",
    })
  } catch (error) {
    console.error("Error saving note:", error)
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 })
  }
}
