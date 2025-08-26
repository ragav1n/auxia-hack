"use client"

import { useState, useEffect } from "react"
import { BarChart3, TrendingUp, AlertTriangle } from "lucide-react"
import api from "../lib/api"
import type { AttendanceRecord } from "../lib/types"
import Card from "../components/Card"
import Badge from "../components/Badge"
import Loader from "../components/Loader"
import ErrorBanner from "../components/ErrorBanner"

export default function Attendance() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAttendance = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await api.get("/student/attendance")
      setAttendance(response.data || [])
    } catch (error) {
      setError("Failed to load attendance data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAttendance()
  }, [])

  if (loading) {
    return <Loader />
  }

  const overallAttendance =
    attendance.length > 0 ? attendance.reduce((sum, record) => sum + record.percent, 0) / attendance.length : 0

  const atRiskCourses = attendance.filter((record) => record.risk === "AT_RISK").length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
        <p className="text-gray-600">Track your class attendance across all courses</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchAttendance} />}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BarChart3 className="h-8 w-8 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Overall Attendance</p>
              <p className="text-2xl font-bold text-gray-900">{Math.round(overallAttendance * 100)}%</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Courses</p>
              <p className="text-2xl font-bold text-gray-900">{attendance.length}</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">At Risk Courses</p>
              <p className="text-2xl font-bold text-gray-900">{atRiskCourses}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Detailed Attendance Table */}
      <Card>
        <div className="flex items-center mb-6">
          <BarChart3 className="h-5 w-5 text-primary-600 mr-2" />
          <h2 className="text-lg font-semibold text-gray-900">Course-wise Attendance</h2>
        </div>

        {attendance.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No attendance data available</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Attended
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Percentage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {attendance.map((record, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{record.course_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{record.attended}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{record.total}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{Math.round(record.percent * 100)}%</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={record.risk === "SAFE" ? "safe" : "at-risk"}>{record.risk}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
