"use client"

import { useState, useEffect } from "react"
import { Brain, FileText, Play, CheckCircle, XCircle, RotateCcw } from "lucide-react"
import { Card } from "../components/ui/Card"
import { Button } from "../components/ui/Button"
import { Loader } from "../components/Loader"
import { useAuth } from "../contexts/AuthContext"

interface Note {
  _id: string
  title: string
  content: string
  createdAt: string
  sourceFiles: string[]
}

interface QuizQuestion {
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
}

interface QuizResult {
  questions: QuizQuestion[]
  userAnswers: number[]
  score: number
  totalQuestions: number
}

export default function QuizPage() {
  const { user } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  const [quiz, setQuiz] = useState<QuizQuestion[]>([])
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [userAnswers, setUserAnswers] = useState<number[]>([])
  const [showResults, setShowResults] = useState(false)
  const [loading, setLoading] = useState(false)
  const [quizStarted, setQuizStarted] = useState(false)

  // Fetch user's notes
  useEffect(() => {
    fetchNotes()
  }, [])

  const fetchNotes = async () => {
    try {
      const response = await fetch("/api/notes")
      if (response.ok) {
        const data = await response.json()
        setNotes(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching notes:", error)
    }
  }

  const generateQuiz = async (noteId: string) => {
    setLoading(true)
    try {
      const response = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ noteId }),
      })

      if (response.ok) {
        const data = await response.json()
        setQuiz(data.questions)
        setQuizStarted(true)
        setCurrentQuestion(0)
        setUserAnswers([])
        setShowResults(false)
      } else {
        alert("Failed to generate quiz")
      }
    } catch (error) {
      console.error("Error generating quiz:", error)
      alert("Error generating quiz")
    } finally {
      setLoading(false)
    }
  }

  const handleAnswerSelect = (answerIndex: number) => {
    const newAnswers = [...userAnswers]
    newAnswers[currentQuestion] = answerIndex
    setUserAnswers(newAnswers)
  }

  const nextQuestion = () => {
    if (currentQuestion < quiz.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    } else {
      // Quiz completed
      setShowResults(true)
    }
  }

  const resetQuiz = () => {
    setQuizStarted(false)
    setQuiz([])
    setCurrentQuestion(0)
    setUserAnswers([])
    setShowResults(false)
    setSelectedNote(null)
  }

  const calculateScore = () => {
    let correct = 0
    quiz.forEach((question, index) => {
      if (userAnswers[index] === question.correctAnswer) {
        correct++
      }
    })
    return correct
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loader />
        <span className="ml-2">Generating quiz questions...</span>
      </div>
    )
  }

  if (showResults) {
    const score = calculateScore()
    const percentage = Math.round((score / quiz.length) * 100)

    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Quiz Results</h1>
          <p className="text-gray-600">Here are your quiz results with explanations</p>
        </div>

        <Card className="mb-6 p-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">
              {score}/{quiz.length}
            </div>
            <div className="text-xl text-gray-700 mb-4">{percentage}% Score</div>
            <div className="flex justify-center space-x-4">
              <Button onClick={resetQuiz} className="flex items-center">
                <RotateCcw className="w-4 h-4 mr-2" />
                Take Another Quiz
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          {quiz.map((question, index) => {
            const userAnswer = userAnswers[index]
            const isCorrect = userAnswer === question.correctAnswer

            return (
              <Card key={index} className="p-6">
                <div className="flex items-start space-x-3 mb-4">
                  {isCorrect ? (
                    <CheckCircle className="w-6 h-6 text-green-500 mt-1" />
                  ) : (
                    <XCircle className="w-6 h-6 text-red-500 mt-1" />
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-3">
                      Question {index + 1}: {question.question}
                    </h3>

                    <div className="space-y-2 mb-4">
                      {question.options.map((option, optionIndex) => (
                        <div
                          key={optionIndex}
                          className={`p-3 rounded-lg border ${
                            optionIndex === question.correctAnswer
                              ? "bg-green-50 border-green-200 text-green-800"
                              : optionIndex === userAnswer && !isCorrect
                                ? "bg-red-50 border-red-200 text-red-800"
                                : "bg-gray-50 border-gray-200"
                          }`}
                        >
                          {option}
                          {optionIndex === question.correctAnswer && (
                            <span className="ml-2 text-green-600 font-medium">✓ Correct</span>
                          )}
                          {optionIndex === userAnswer && !isCorrect && (
                            <span className="ml-2 text-red-600 font-medium">✗ Your answer</span>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-blue-800 text-sm">
                        <strong>Explanation:</strong> {question.explanation}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    )
  }

  if (quizStarted && quiz.length > 0) {
    const question = quiz[currentQuestion]
    const progress = ((currentQuestion + 1) / quiz.length) * 100

    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">
              Question {currentQuestion + 1} of {quiz.length}
            </h1>
            <div className="text-sm text-gray-500">{selectedNote?.title}</div>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">{question.question}</h2>

          <div className="space-y-3 mb-6">
            {question.options.map((option, index) => (
              <button
                key={index}
                onClick={() => handleAnswerSelect(index)}
                className={`w-full p-4 text-left rounded-lg border transition-colors ${
                  userAnswers[currentQuestion] === index
                    ? "bg-blue-50 border-blue-300 text-blue-800"
                    : "bg-white border-gray-200 hover:bg-gray-50"
                }`}
              >
                <div className="flex items-center">
                  <div
                    className={`w-4 h-4 rounded-full border-2 mr-3 ${
                      userAnswers[currentQuestion] === index ? "bg-blue-600 border-blue-600" : "border-gray-300"
                    }`}
                  />
                  {option}
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={resetQuiz}>
              Exit Quiz
            </Button>

            <Button
              onClick={nextQuestion}
              disabled={userAnswers[currentQuestion] === undefined}
              className="flex items-center"
            >
              {currentQuestion === quiz.length - 1 ? "Finish Quiz" : "Next Question"}
              <Play className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center">
          <Brain className="w-8 h-8 mr-3 text-blue-600" />
          AI Quiz Generator
        </h1>
        <p className="text-gray-600">
          Generate interactive quizzes from your AI-generated notes to test your understanding
        </p>
      </div>

      {notes.length === 0 ? (
        <Card className="p-8 text-center">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Notes Available</h3>
          <p className="text-gray-600 mb-4">You need to generate some notes first before creating quizzes.</p>
          <Button onClick={() => (window.location.href = "/notes")}>Generate Notes</Button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <Card key={note._id} className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <FileText className="w-6 h-6 text-blue-600" />
                <span className="text-xs text-gray-500">{new Date(note.createdAt).toLocaleDateString()}</span>
              </div>

              <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{note.title}</h3>

              <p className="text-sm text-gray-600 mb-4 line-clamp-3">{note.content.substring(0, 150)}...</p>

              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">{note.sourceFiles?.length || 0} source files</span>

                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedNote(note)
                    generateQuiz(note._id)
                  }}
                  className="flex items-center"
                >
                  <Play className="w-4 h-4 mr-1" />
                  Start Quiz
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
