export interface User {
  userId: string
  role: string
  name: string
  email: string
}

export interface Course {
  _id: string
  name: string
}

export interface TimetableSlot {
  course_id: string
  weekday: string
  start: string
  end: string
  kind: string
  room: string
}

export interface AttendanceRecord {
  course_id: string
  attended: number
  total: number
  percent: number
  risk: "SAFE" | "AT_RISK"
}

export interface FeedbackData {
  course_id: string
  faculty_id: string
  context: {
    session_type: string
    topic_tag: string[]
    delivery_mode: string
    class_size_band: string
    term: string
    week_no: number
  }
  ratings: {
    clarity: { value: number; label: string }
    pace: { value: number; label: string }
    engagement: { value: number; label: string }
    materials_quality: { value: number; label: string }
    assessment_fairness: { value: number; label: string }
  }
  signals: {
    pain_points: string[]
    positive_signals: string[]
  }
  impact: {
    impact_on_learning: string
    frequency: string
    priority_to_fix: string
  }
  evidence: {
    example_good: string
    example_to_improve: string
  }
  student_effort: {
    self_study_hours_per_week: string
    attendance_band: string
  }
  overall: {
    overall_sentiment: string
    overall_rating: number
  }
}

export interface FeedbackDocument extends FeedbackData {
  _id?: string
  student_id: string
  submitted_at: Date
  academic_year: number
}
