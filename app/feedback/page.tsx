"use client"

import type React from "react"
import { useState } from "react"
import { Send, Star, Plus, X } from "lucide-react"
import api from "../lib/api"
import Card from "../components/Card"
import Loader from "../components/Loader"
import ErrorBanner from "../components/ErrorBanner"
import toast from "react-hot-toast"

const RATING_LABELS = {
  1: "Poor",
  2: "Below Average",
  3: "Average",
  4: "Good",
  5: "Excellent",
}

const CS_COURSES = [
  { _id: "CS101", name: "Programming Fundamentals" },
  { _id: "CS102", name: "Data Structures and Algorithms" },
  { _id: "CS201", name: "Object Oriented Programming" },
  { _id: "CS202", name: "Database Management Systems" },
  { _id: "CS301", name: "Operating Systems" },
  { _id: "CS302", name: "Computer Networks" },
  { _id: "CS303", name: "Software Engineering" },
  { _id: "CS401", name: "Machine Learning" },
  { _id: "CS402", name: "Artificial Intelligence" },
  { _id: "CS403", name: "Web Development" },
  { _id: "CS404", name: "Mobile App Development" },
  { _id: "CS405", name: "Cybersecurity" },
  { _id: "CS406", name: "Cloud Computing" },
  { _id: "CS407", name: "Computer Graphics" },
  { _id: "CS408", name: "Compiler Design" },
]

const COURSE_FACULTY_MAPPING: Record<string, { id: string; name: string }> = {
  CS101: { id: "FAC001", name: "Dr. Sarah Johnson" },
  CS102: { id: "FAC002", name: "Prof. Michael Chen" },
  CS201: { id: "FAC003", name: "Dr. Emily Rodriguez" },
  CS202: { id: "FAC004", name: "Prof. David Kumar" },
  CS301: { id: "FAC005", name: "Dr. Lisa Thompson" },
  CS302: { id: "FAC006", name: "Prof. James Wilson" },
  CS303: { id: "FAC007", name: "Dr. Maria Garcia" },
  CS401: { id: "FAC008", name: "Prof. Robert Lee" },
  CS402: { id: "FAC009", name: "Dr. Jennifer Brown" },
  CS403: { id: "FAC010", name: "Prof. Kevin Zhang" },
  CS404: { id: "FAC011", name: "Dr. Amanda Davis" },
  CS405: { id: "FAC012", name: "Prof. Thomas Miller" },
  CS406: { id: "FAC013", name: "Dr. Rachel Green" },
  CS407: { id: "FAC014", name: "Prof. Daniel Kim" },
  CS408: { id: "FAC015", name: "Dr. Nicole White" },
}

const PAIN_POINTS_OPTIONS = [
  "insufficient_examples",
  "unclear_explanations",
  "too_fast_pace",
  "too_slow_pace",
  "poor_materials",
  "lack_of_interaction",
  "technical_issues",
  "assessment_unclear",
]

const POSITIVE_SIGNALS_OPTIONS = [
  "interactive_sessions",
  "good_real_world_examples",
  "clear_explanations",
  "well_paced",
  "helpful_materials",
  "engaging_delivery",
  "fair_assessments",
  "responsive_to_questions",
]

export default function Feedback() {
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    course_id: "",
    faculty_id: "",
    context: {
      session_type: "lecture",
      topic_tag: [] as string[],
      delivery_mode: "in_person",
      class_size_band: "31-60",
      term: "2025-odd",
      week_no: 1,
    },
    ratings: {
      clarity: { value: 5, label: "Excellent" },
      pace: { value: 5, label: "Excellent" },
      engagement: { value: 5, label: "Excellent" },
      materials_quality: { value: 5, label: "Excellent" },
      assessment_fairness: { value: 5, label: "Excellent" },
    },
    signals: {
      pain_points: [] as string[],
      positive_signals: [] as string[],
    },
    impact: {
      impact_on_learning: "high",
      frequency: "often",
      priority_to_fix: "medium",
    },
    evidence: {
      example_good: "",
      example_to_improve: "",
    },
    student_effort: {
      self_study_hours_per_week: "2-3",
      attendance_band: "76-90%",
    },
    overall: {
      overall_sentiment: "positive",
      overall_rating: 4,
    },
  })

  const [newTopicTag, setNewTopicTag] = useState("")

  const handleCourseChange = (courseId: string) => {
    const faculty = COURSE_FACULTY_MAPPING[courseId]
    setFormData((prev) => ({
      ...prev,
      course_id: courseId,
      faculty_id: faculty ? faculty.id : "",
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.course_id || !formData.faculty_id) {
      toast.error("Please fill in all required fields")
      return
    }

    setSubmitting(true)

    try {
      await api.post("/feedback", formData)
      toast.success("Feedback submitted successfully!")

      setFormData({
        course_id: "",
        faculty_id: "",
        context: {
          session_type: "lecture",
          topic_tag: [],
          delivery_mode: "in_person",
          class_size_band: "31-60",
          term: "2025-odd",
          week_no: 1,
        },
        ratings: {
          clarity: { value: 5, label: "Excellent" },
          pace: { value: 5, label: "Excellent" },
          engagement: { value: 5, label: "Excellent" },
          materials_quality: { value: 5, label: "Excellent" },
          assessment_fairness: { value: 5, label: "Excellent" },
        },
        signals: {
          pain_points: [],
          positive_signals: [],
        },
        impact: {
          impact_on_learning: "high",
          frequency: "often",
          priority_to_fix: "medium",
        },
        evidence: {
          example_good: "",
          example_to_improve: "",
        },
        student_effort: {
          self_study_hours_per_week: "2-3",
          attendance_band: "76-90%",
        },
        overall: {
          overall_sentiment: "positive",
          overall_rating: 4,
        },
      })
    } catch (error) {
      toast.error("Failed to submit feedback")
    } finally {
      setSubmitting(false)
    }
  }

  const handleRatingChange = (category: keyof typeof formData.ratings, value: number) => {
    setFormData((prev) => ({
      ...prev,
      ratings: {
        ...prev.ratings,
        [category]: {
          value,
          label: RATING_LABELS[value as keyof typeof RATING_LABELS],
        },
      },
    }))
  }

  const addTopicTag = () => {
    if (newTopicTag.trim() && !formData.context.topic_tag.includes(newTopicTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        context: {
          ...prev.context,
          topic_tag: [...prev.context.topic_tag, newTopicTag.trim()],
        },
      }))
      setNewTopicTag("")
    }
  }

  const removeTopicTag = (tag: string) => {
    setFormData((prev) => ({
      ...prev,
      context: {
        ...prev.context,
        topic_tag: prev.context.topic_tag.filter((t) => t !== tag),
      },
    }))
  }

  const toggleSignal = (type: "pain_points" | "positive_signals", signal: string) => {
    setFormData((prev) => ({
      ...prev,
      signals: {
        ...prev.signals,
        [type]: prev.signals[type].includes(signal)
          ? prev.signals[type].filter((s) => s !== signal)
          : [...prev.signals[type], signal],
      },
    }))
  }

  if (loading) {
    return <Loader />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Course Feedback</h1>
        <p className="text-gray-600">Share comprehensive feedback about your learning experience</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => setError(null)} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="course" className="block text-sm font-medium text-gray-700 mb-2">
                Course *
              </label>
              <select
                id="course"
                required
                value={formData.course_id}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="input-field"
                disabled={submitting}
              >
                <option value="">Select a course</option>
                {CS_COURSES.map((course) => (
                  <option key={course._id} value={course._id}>
                    {course._id} - {course.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="faculty" className="block text-sm font-medium text-gray-700 mb-2">
                Faculty *
              </label>
              <div className="input-field bg-gray-50">
                {formData.course_id && COURSE_FACULTY_MAPPING[formData.course_id] ? (
                  <span className="text-gray-900">
                    {COURSE_FACULTY_MAPPING[formData.course_id].name} ({COURSE_FACULTY_MAPPING[formData.course_id].id})
                  </span>
                ) : (
                  <span className="text-gray-500">Select a course first</span>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Context */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Session Context</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Session Type</label>
              <select
                value={formData.context.session_type}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    context: { ...prev.context, session_type: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="lecture">Lecture</option>
                <option value="tutorial">Tutorial</option>
                <option value="lab">Lab</option>
                <option value="seminar">Seminar</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Mode</label>
              <select
                value={formData.context.delivery_mode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    context: { ...prev.context, delivery_mode: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="in_person">In Person</option>
                <option value="online">Online</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Class Size</label>
              <select
                value={formData.context.class_size_band}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    context: { ...prev.context, class_size_band: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="1-30">1-30 students</option>
                <option value="31-60">31-60 students</option>
                <option value="61-90">61-90 students</option>
                <option value="90+">90+ students</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Week Number</label>
              <input
                type="number"
                min="1"
                max="16"
                value={formData.context.week_no}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    context: { ...prev.context, week_no: Number.parseInt(e.target.value) || 1 },
                  }))
                }
                className="input-field"
                disabled={submitting}
              />
            </div>
          </div>

          {/* Topic Tags */}
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Topic Tags</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newTopicTag}
                onChange={(e) => setNewTopicTag(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTopicTag())}
                className="input-field flex-1"
                placeholder="Add topic tag"
                disabled={submitting}
              />
              <button
                type="button"
                onClick={addTopicTag}
                className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                disabled={submitting}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.context.topic_tag.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTopicTag(tag)}
                    className="ml-1 text-blue-600 hover:text-blue-800"
                    disabled={submitting}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </Card>

        {/* Ratings */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Ratings</h3>
          <div className="space-y-4">
            {Object.entries(formData.ratings).map(([category, rating]) => (
              <div key={category}>
                <label className="block text-sm font-medium text-gray-700 mb-2 capitalize">
                  {category.replace("_", " ")} *
                </label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleRatingChange(category as keyof typeof formData.ratings, value)}
                      className={`p-1 rounded ${
                        value <= rating.value ? "text-yellow-400" : "text-gray-300"
                      } hover:text-yellow-400 transition-colors`}
                      disabled={submitting}
                    >
                      <Star className="h-6 w-6 fill-current" />
                    </button>
                  ))}
                  <span className="ml-2 text-sm text-gray-600">
                    {rating.value}/5 - {rating.label}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Signals */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Feedback Signals</h3>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Pain Points</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {PAIN_POINTS_OPTIONS.map((option) => (
                <label key={option} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.signals.pain_points.includes(option)}
                    onChange={() => toggleSignal("pain_points", option)}
                    className="mr-2"
                    disabled={submitting}
                  />
                  <span className="text-sm">{option.replace("_", " ")}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Positive Signals</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {POSITIVE_SIGNALS_OPTIONS.map((option) => (
                <label key={option} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.signals.positive_signals.includes(option)}
                    onChange={() => toggleSignal("positive_signals", option)}
                    className="mr-2"
                    disabled={submitting}
                  />
                  <span className="text-sm">{option.replace("_", " ")}</span>
                </label>
              ))}
            </div>
          </div>
        </Card>

        {/* Impact */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Impact Assessment</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Impact on Learning</label>
              <select
                value={formData.impact.impact_on_learning}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    impact: { ...prev.impact, impact_on_learning: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Frequency</label>
              <select
                value={formData.impact.frequency}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    impact: { ...prev.impact, frequency: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="rarely">Rarely</option>
                <option value="sometimes">Sometimes</option>
                <option value="often">Often</option>
                <option value="always">Always</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Priority to Fix</label>
              <select
                value={formData.impact.priority_to_fix}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    impact: { ...prev.impact, priority_to_fix: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Evidence */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Evidence & Examples</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Good Example</label>
              <textarea
                rows={3}
                value={formData.evidence.example_good}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    evidence: { ...prev.evidence, example_good: e.target.value },
                  }))
                }
                className="input-field resize-none"
                placeholder="Describe something that worked well..."
                disabled={submitting}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Example to Improve</label>
              <textarea
                rows={3}
                value={formData.evidence.example_to_improve}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    evidence: { ...prev.evidence, example_to_improve: e.target.value },
                  }))
                }
                className="input-field resize-none"
                placeholder="Describe something that could be improved..."
                disabled={submitting}
              />
            </div>
          </div>
        </Card>

        {/* Student Effort */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Your Engagement</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Self-Study Hours per Week</label>
              <select
                value={formData.student_effort.self_study_hours_per_week}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    student_effort: { ...prev.student_effort, self_study_hours_per_week: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="0-1">0-1 hours</option>
                <option value="2-3">2-3 hours</option>
                <option value="4-5">4-5 hours</option>
                <option value="6+">6+ hours</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Attendance Rate</label>
              <select
                value={formData.student_effort.attendance_band}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    student_effort: { ...prev.student_effort, attendance_band: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="0-25%">0-25%</option>
                <option value="26-50%">26-50%</option>
                <option value="51-75%">51-75%</option>
                <option value="76-90%">76-90%</option>
                <option value="91-100%">91-100%</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Overall */}
        <Card>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Overall Assessment</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Overall Sentiment</label>
              <select
                value={formData.overall.overall_sentiment}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    overall: { ...prev.overall, overall_sentiment: e.target.value },
                  }))
                }
                className="input-field"
                disabled={submitting}
              >
                <option value="very_negative">Very Negative</option>
                <option value="negative">Negative</option>
                <option value="neutral">Neutral</option>
                <option value="positive">Positive</option>
                <option value="very_positive">Very Positive</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Overall Rating</label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        overall: { ...prev.overall, overall_rating: rating },
                      }))
                    }
                    className={`p-1 rounded ${
                      rating <= formData.overall.overall_rating ? "text-yellow-400" : "text-gray-300"
                    } hover:text-yellow-400 transition-colors`}
                    disabled={submitting}
                  >
                    <Star className="h-6 w-6 fill-current" />
                  </button>
                ))}
                <span className="ml-2 text-sm text-gray-600">{formData.overall.overall_rating}/5</span>
              </div>
            </div>
          </div>
        </Card>

        <button type="submit" disabled={submitting} className="w-full btn-primary flex items-center justify-center">
          <Send className="mr-2 h-4 w-4" />
          {submitting ? "Submitting..." : "Submit Comprehensive Feedback"}
        </button>
      </form>
    </div>
  )
}
