"use client";

import { useState } from "react";
import { BookOpen, RotateCcw, ChevronLeft, ChevronRight, Sparkles, AlertTriangle } from "lucide-react";

interface Flashcard {
  question: string;
  answer: string;
}

export default function FlashcardsPage() {
  const [inputText, setInputText] = useState("");
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [currentCard, setCurrentCard] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showStudyMode, setShowStudyMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const generateFlashcards = async () => {
    if (!inputText.trim()) return;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/flashcards/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // important: ensures cookie `token` is sent
        credentials: "include",
        body: JSON.stringify({ content: inputText }),
      });

      const maybeJson = await response
        .clone()
        .json()
        .catch(async () => ({ error: await response.text().catch(() => "Failed to parse server response") }));

      if (!response.ok) {
        const serverError = (maybeJson as any)?.error || "Failed to generate flashcards";
        throw new Error(serverError);
      }

      const data = maybeJson as { flashcards: Flashcard[] };
      if (!data?.flashcards || !Array.isArray(data.flashcards) || data.flashcards.length === 0) {
        throw new Error("No flashcards returned by server");
      }

      setFlashcards(data.flashcards);
      setShowStudyMode(true);
      setCurrentCard(0);
      setIsFlipped(false);
    } catch (error: any) {
      console.error("Error generating flashcards:", error);
      setErrorMsg(error?.message || "Failed to generate flashcards. Please try again.");
      setShowStudyMode(false);
      setFlashcards([]);
    } finally {
      setIsGenerating(false);
    }
  };

  const nextCard = () => {
    if (currentCard < flashcards.length - 1) {
      setCurrentCard((c) => c + 1);
      setIsFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentCard > 0) {
      setCurrentCard((c) => c - 1);
      setIsFlipped(false);
    }
  };

  const resetStudy = () => {
    setCurrentCard(0);
    setIsFlipped(false);
  };

  const startOver = () => {
    setShowStudyMode(false);
    setFlashcards([]);
    setInputText("");
    setCurrentCard(0);
    setIsFlipped(false);
    setErrorMsg(null);
  };

  if (showStudyMode && flashcards.length > 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <BookOpen className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">Study Mode</h1>
          </div>
          <button
            onClick={startOver}
            className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
          >
            Create New Set
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>
              Card {currentCard + 1} of {flashcards.length}
            </span>
            <span>{Math.round(((currentCard + 1) / flashcards.length) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentCard + 1) / flashcards.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Flashcard */}
        <div className="flex justify-center mb-8">
          <div className="relative w-full max-w-2xl h-80">
            <div
              className={`absolute inset-0 w-full h-full transition-transform duration-500 transform-style-preserve-3d cursor-pointer ${
                isFlipped ? "rotate-y-180" : ""
              }`}
              onClick={() => setIsFlipped(!isFlipped)}
            >
              {/* Front of card (Question) */}
              <div className="absolute inset-0 w-full h-full backface-hidden bg-white rounded-xl shadow-lg border border-gray-200 p-8 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-sm text-gray-500 mb-4">Question</div>
                  <p className="text-xl font-medium text-gray-900 leading-relaxed">
                    {flashcards[currentCard]?.question}
                  </p>
                  <div className="mt-6 text-sm text-gray-400">Click to reveal answer</div>
                </div>
              </div>

              {/* Back of card (Answer) */}
              <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-blue-50 rounded-xl shadow-lg border border-blue-200 p-8 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-sm text-blue-600 mb-4">Answer</div>
                  <p className="text-xl font-medium text-gray-900 leading-relaxed">{flashcards[currentCard]?.answer}</p>
                  <div className="mt-6 text-sm text-blue-400">Click to see question</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center justify-center space-x-4 mb-6">
          <button
            onClick={prevCard}
            disabled={currentCard === 0}
            className="flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </button>

          <button
            onClick={resetStudy}
            className="flex items-center px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg transition-colors"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </button>

          <button
            onClick={nextCard}
            disabled={currentCard === flashcards.length - 1}
            className="flex items-center px-4 py-2 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed text-gray-700 rounded-lg transition-colors"
          >
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </button>
        </div>

        {/* Study Stats */}
        <div className="bg-gray-50 rounded-lg p-4 text-center">
          <p className="text-sm text-gray-600">
            {currentCard === flashcards.length - 1
              ? "🎉 You've completed all cards!"
              : "Keep going! You're doing great."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center space-x-3 mb-6">
        <BookOpen className="h-8 w-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-gray-900">AI Flashcards Generator</h1>
      </div>

      {/* Error area */}
      {errorMsg && (
        <div className="mb-4 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-red-800">
          <AlertTriangle className="h-5 w-5 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold">Request failed</div>
            <div>{errorMsg}</div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="mb-6">
          <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
            Study Material
          </label>
          <textarea
            id="content"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste your study material here... (notes, textbook content, lecture slides, etc.)"
            className="w-full h-64 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <p className="mt-2 text-sm text-gray-500">
            Enter any study material and AI will create flashcards with questions and answers to help you learn.
          </p>
        </div>

        <button
          onClick={generateFlashcards}
          disabled={!inputText.trim() || isGenerating}
          className="flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Generating Flashcards...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Flashcards
            </>
          )}
        </button>
      </div>

      {/* Instructions */}
      <div className="mt-8 bg-blue-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-3">How it works:</h3>
        <ol className="list-decimal list-inside space-y-2 text-blue-800">
          <li>Paste your study material in the text area above</li>
          <li>Click "Generate Flashcards" to create AI-powered question-answer pairs</li>
          <li>Study with interactive flip cards — click to reveal answers</li>
          <li>Navigate through your flashcard deck with the controls</li>
        </ol>
      </div>
    </div>
  );
}
