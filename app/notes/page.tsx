"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card } from "../components/ui/Card"
import { Button } from "../components/ui/Button"
import { Input } from "../components/ui/Input"
import { Loader } from "../components/Loader"
import { Upload, FileText, File, X, Sparkles, Search, Trash2, Eye, Calendar, Download } from "lucide-react"
import jsPDF from "jspdf"

interface UploadedFile {
  file: File
  id: string
  status: "pending" | "processing" | "completed" | "error"
  preview?: string
}

interface SavedNote {
  _id: string
  title: string
  content: string
  source_files: string[]
  tags: string[]
  course_id?: string
  created_at: string
  updated_at: string
}

export default function NotesPage() {
  const [activeTab, setActiveTab] = useState<"generate" | "manage">("generate")
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedNotes, setGeneratedNotes] = useState<string>("")
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>([])
  const [isLoadingNotes, setIsLoadingNotes] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedNote, setSelectedNote] = useState<SavedNote | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (activeTab === "manage") {
      fetchSavedNotes()
    }
  }, [activeTab])

  const fetchSavedNotes = async () => {
    setIsLoadingNotes(true)
    try {
      console.log("[v0] Fetching saved notes...")
      const response = await fetch("/api/notes")
      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Notes API response:", data)
        setSavedNotes(data.data || data.notes || [])
      } else {
        console.error("[v0] Failed to fetch notes:", response.status)
      }
    } catch (error) {
      console.error("Error fetching notes:", error)
    } finally {
      setIsLoadingNotes(false)
    }
  }

  const deleteNote = async (noteId: string) => {
    if (!confirm("Are you sure you want to delete this note?")) return

    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: "DELETE",
      })

      if (response.ok) {
        setSavedNotes((prev) => prev.filter((note) => note._id !== noteId))
        setSelectedNote(null)
        alert("Note deleted successfully!")
      }
    } catch (error) {
      console.error("Error deleting note:", error)
      alert("Failed to delete note")
    }
  }

  const filteredNotes = savedNotes.filter(
    (note) =>
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (note.source_files || []).some((file) => file.toLowerCase().includes(searchQuery.toLowerCase())),
  )

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    const validFiles = files.filter(
      (file) =>
        file.type === "application/pdf" ||
        file.type === "text/plain" ||
        file.name.endsWith(".txt") ||
        file.name.endsWith(".pdf"),
    )

    const newFiles: UploadedFile[] = validFiles.map((file) => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      status: "pending",
      preview: file.type === "text/plain" ? "Text file ready for processing" : "PDF file ready for processing",
    }))

    setUploadedFiles((prev) => [...prev, ...newFiles])
  }

  const removeFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.id !== id))
  }

  const generateNotes = async () => {
    if (uploadedFiles.length === 0) return

    setIsGenerating(true)
    setGeneratedNotes("")

    try {
      console.log("[v0] Starting notes generation with", uploadedFiles.length, "files")

      // Update file status to processing
      setUploadedFiles((prev) => prev.map((file) => ({ ...file, status: "processing" })))

      const formData = new FormData()
      uploadedFiles.forEach(({ file }) => {
        formData.append("files", file)
      })

      console.log("[v0] Sending request to /api/notes/generate")
      const response = await fetch("/api/notes/generate", {
        method: "POST",
        body: formData,
      })

      console.log("[v0] Response status:", response.status)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }))
        console.error("[v0] API Error:", errorData)
        throw new Error(errorData.error || `Server error: ${response.status}`)
      }

      const data = await response.json()
      console.log("[v0] Notes generated successfully")
      setGeneratedNotes(data.notes)

      // Update file status to completed
      setUploadedFiles((prev) => prev.map((file) => ({ ...file, status: "completed" })))
    } catch (error) {
      console.error("[v0] Error generating notes:", error)
      alert(`Failed to generate notes: ${error instanceof Error ? error.message : "Unknown error"}`)
      setUploadedFiles((prev) => prev.map((file) => ({ ...file, status: "error" })))
    } finally {
      setIsGenerating(false)
    }
  }

  const saveNotes = async () => {
    if (!generatedNotes.trim()) return

    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `Notes from ${uploadedFiles.map((f) => f.file.name).join(", ")}`,
          content: generatedNotes,
          source_files: uploadedFiles.map((f) => f.file.name),
        }),
      })

      if (response.ok) {
        // Reset form
        setUploadedFiles([])
        setGeneratedNotes("")
        alert("Notes saved successfully!")
        if (activeTab === "manage") {
          fetchSavedNotes()
        }
      }
    } catch (error) {
      console.error("Error saving notes:", error)
      alert("Failed to save notes")
    }
  }

  const downloadAsPDF = async (note: SavedNote) => {
    try {
      const doc = new jsPDF()

      // Set title
      doc.setFontSize(16)
      doc.setFont(undefined, "bold")
      doc.text(note.title, 20, 20)

      // Add metadata
      doc.setFontSize(10)
      doc.setFont(undefined, "normal")
      doc.text(`Created: ${formatDate(note.created_at)}`, 20, 35)
      if ((note.source_files || []).length > 0) {
        doc.text(`Source Files: ${(note.source_files || []).join(", ")}`, 20, 45)
      }

      // Add content
      doc.setFontSize(12)
      const splitContent = doc.splitTextToSize(note.content, 170)
      doc.text(splitContent, 20, 60)

      // Save the PDF
      doc.save(`${note.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.pdf`)
    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Failed to generate PDF")
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Notes Generator</h1>
          <p className="text-gray-600 mt-1">Upload PDFs or text files to generate comprehensive notes using AI</p>
        </div>
      </div>

      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("generate")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "generate" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Generate Notes
        </button>
        <button
          onClick={() => setActiveTab("manage")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
            activeTab === "manage" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
          }`}
        >
          My Notes
        </button>
      </div>

      {activeTab === "generate" ? (
        <>
          {/* File Upload Section */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              Upload Files
            </h2>

            <div className="space-y-4">
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-lg font-medium text-gray-700">Drop files here or click to upload</p>
                <p className="text-sm text-gray-500 mt-1">Supports PDF and TXT files</p>
              </div>

              <Input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.txt,text/plain,application/pdf"
                onChange={handleFileUpload}
                className="hidden"
              />

              {/* Uploaded Files List */}
              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-700">Uploaded Files:</h3>
                  {uploadedFiles.map((uploadedFile) => (
                    <div key={uploadedFile.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {uploadedFile.file.type === "application/pdf" ? (
                          <FileText className="w-5 h-5 text-red-500" />
                        ) : (
                          <File className="w-5 h-5 text-blue-500" />
                        )}
                        <div>
                          <p className="font-medium text-sm">{uploadedFile.file.name}</p>
                          <p className="text-xs text-gray-500">
                            {(uploadedFile.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {uploadedFile.status === "processing" && <Loader className="w-4 h-4" />}
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            uploadedFile.status === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : uploadedFile.status === "processing"
                                ? "bg-blue-100 text-blue-800"
                                : uploadedFile.status === "completed"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                          }`}
                        >
                          {uploadedFile.status}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(uploadedFile.id)}
                          className="p-1 h-auto"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Generate Button */}
              <Button onClick={generateNotes} disabled={uploadedFiles.length === 0 || isGenerating} className="w-full">
                {isGenerating ? (
                  <>
                    <Loader className="w-4 h-4 mr-2" />
                    Generating Notes...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Notes with AI
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Generated Notes Section */}
          {generatedNotes && (
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Generated Notes
                </h2>
                <Button onClick={saveNotes} variant="outline">
                  Save Notes
                </Button>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">{generatedNotes}</pre>
              </div>
            </Card>
          )}
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Notes List */}
            <div className="lg:col-span-1">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">My Notes</h2>
                  <Button onClick={fetchSavedNotes} variant="outline" size="sm">
                    Refresh
                  </Button>
                </div>

                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search notes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>

                {/* Notes List */}
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {isLoadingNotes ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader className="w-6 h-6" />
                    </div>
                  ) : filteredNotes.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No notes found</p>
                  ) : (
                    filteredNotes.map((note) => (
                      <div
                        key={note._id}
                        onClick={() => setSelectedNote(note)}
                        className={`p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedNote?._id === note._id
                            ? "bg-blue-50 border-blue-200 border"
                            : "bg-gray-50 hover:bg-gray-100"
                        }`}
                      >
                        <h3 className="font-medium text-sm truncate">{note.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Calendar className="w-3 h-3 text-gray-400" />
                          <span className="text-xs text-gray-500">{formatDate(note.created_at)}</span>
                        </div>
                        {(note.source_files || []).length > 0 && (
                          <div className="flex items-center gap-1 mt-1">
                            <File className="w-3 h-3 text-gray-400" />
                            <span className="text-xs text-gray-500">{(note.source_files || []).length} files</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>

            {/* Note Viewer */}
            <div className="lg:col-span-2">
              <Card className="p-6">
                {selectedNote ? (
                  <>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-semibold">{selectedNote.title}</h2>
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => downloadAsPDF(selectedNote)}
                          variant="outline"
                          size="sm"
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Download className="w-4 h-4 mr-1" />
                          PDF
                        </Button>
                        <Button
                          onClick={() => deleteNote(selectedNote._id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Metadata */}
                    <div className="flex flex-wrap gap-4 mb-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Created: {formatDate(selectedNote.created_at)}
                      </div>
                      {(selectedNote.source_files || []).length > 0 && (
                        <div className="flex items-center gap-1">
                          <File className="w-4 h-4" />
                          Files: {(selectedNote.source_files || []).join(", ")}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                      <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">{selectedNote.content}</pre>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-center py-12 text-gray-500">
                    <div className="text-center">
                      <Eye className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>Select a note to view its content</p>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
