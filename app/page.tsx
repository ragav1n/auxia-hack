"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { MessageSquare, History, FileText } from "lucide-react"
import api from "./lib/api"
import Card from "./components/Card"
import Badge from "./components/Badge"
import Loader from "./components/Loader"
import ErrorBanner from "./components/ErrorBanner"

interface FeedbackHistory {
  _id: string
  course_id: string
  faculty_id: string
  overall: {
    overall_rating: number
    overall_sentiment: string
  }
  submitted_at: string
}

interface RecentNote {
  _id: string
  title: string
  content: string
  source_files: string[]
  created_at: string
}

export default function Dashboard() {
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackHistory[]>([])
  const [recentNotes, setRecentNotes] = useState<RecentNote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)

      console.log("[v0] Fetching dashboard data...")

      const feedbackRes = await api.get("/feedback/history")
      const notesRes = await api.get("/notes?limit=3")

      console.log("[v0] Feedback response:", feedbackRes.data)
      console.log("[v0] Notes response:", notesRes.data)

      const feedbackData = feedbackRes.data?.data || feedbackRes.data || []
      console.log("[v0] Setting feedback history:", feedbackData)
      setFeedbackHistory(feedbackData)

      const notesData = notesRes.data?.data || notesRes.data || []
      setRecentNotes(Array.isArray(notesData) ? notesData : [])
    } catch (error) {
      console.error("[v0] Dashboard fetch error:", error)
      setError("Failed to load dashboard data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  console.log("[v0] Rendering dashboard with feedback history:", feedbackHistory)

  if (loading) {
    return <Loader />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome to your student portal</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchDashboardData} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center mb-4">
            <History className="h-5 w-5 text-primary-600 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Recent Feedback</h2>
          </div>

          {feedbackHistory.length === 0 ? (
            <p className="text-gray-500 text-sm">No feedback submitted yet</p>
          ) : (
            <div className="space-y-3">
              {feedbackHistory.map((feedback) => (
                <div key={feedback._id} className="border-l-4 border-green-500 pl-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">{feedback.course_id}</p>
                      <p className="text-sm text-gray-600">Rating: {feedback.overall?.overall_rating || "N/A"}/5</p>
                    </div>
                    <Badge variant={feedback.overall?.overall_sentiment === "positive" ? "safe" : "at-risk"}>
                      {feedback.overall?.overall_sentiment || "neutral"}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{new Date(feedback.submitted_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center mb-4">
            <FileText className="h-5 w-5 text-primary-600 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Recent Notes</h2>
          </div>

          {!Array.isArray(recentNotes) || recentNotes.length === 0 ? (
            <p className="text-gray-500 text-sm">No notes generated yet</p>
          ) : (
            <div className="space-y-3">
              {recentNotes.map((note) => (
                <div key={note._id} className="border-l-4 border-blue-500 pl-3">
                  <div>
                    <p className="font-medium text-gray-900 truncate">{note.title}</p>
                    <p className="text-sm text-gray-600">
                      {(note.source_files || []).length} file{(note.source_files || []).length !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{new Date(note.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}

          <Link
            href="/notes"
            className="inline-flex items-center text-primary-600 hover:text-primary-700 text-sm font-medium mt-3"
          >
            View All Notes →
          </Link>
        </Card>

        <Card>
          <div className="flex items-center mb-4">
            <MessageSquare className="h-5 w-5 text-primary-600 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Feedback</h2>
          </div>

          <p className="text-gray-600 text-sm mb-4">
            Share your thoughts about courses and help improve the learning experience.
          </p>

          <Link href="/feedback" className="inline-flex items-center btn-primary w-full justify-center">
            Give Feedback
          </Link>
        </Card>
      </div>
    </div>
  )
}
