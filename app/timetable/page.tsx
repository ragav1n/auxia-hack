"use client"

import { useState, useEffect } from "react"
import { Calendar, Clock, MapPin } from "lucide-react"
import api from "../lib/api"
import type { TimetableSlot } from "../lib/types"
import Card from "../components/Card"
import Badge from "../components/Badge"
import Loader from "../components/Loader"
import ErrorBanner from "../components/ErrorBanner"

export default function Timetable() {
  const [timetable, setTimetable] = useState<TimetableSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTimetable = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get("/student/timetable")
      setTimetable(response.data.slots || [])
    } catch (error) {
      setError("Failed to load timetable")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTimetable()
  }, [])

  const weekdays = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]

  const groupedTimetable = weekdays.reduce(
    (acc, day) => {
      acc[day] = timetable.filter((slot) => slot.weekday === day).sort((a, b) => a.start.localeCompare(b.start))
      return acc
    },
    {} as Record<string, TimetableSlot[]>,
  )

  if (loading) {
    return <Loader />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Timetable</h1>
        <p className="text-gray-600">Your weekly class schedule</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchTimetable} />}

      <div className="space-y-6">
        {weekdays.map((day) => (
          <Card key={day}>
            <div className="flex items-center mb-4">
              <Calendar className="h-5 w-5 text-primary-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-900">{day}</h2>
            </div>

            {groupedTimetable[day].length === 0 ? (
              <p className="text-gray-500 text-sm">No classes scheduled</p>
            ) : (
              <div className="space-y-3">
                {groupedTimetable[day].map((slot, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{slot.course_id}</h3>
                        <div className="flex items-center mt-1 space-x-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {slot.start} - {slot.end}
                          </div>
                          <div className="flex items-center">
                            <MapPin className="h-4 w-4 mr-1" />
                            {slot.room}
                          </div>
                        </div>
                      </div>
                      <Badge variant={slot.kind === "lecture" ? "safe" : "at-risk"}>{slot.kind}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  )
}
