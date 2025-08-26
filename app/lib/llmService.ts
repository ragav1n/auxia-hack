interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string
    }
  }>
}

interface GenerateNotesRequest {
  file: File
  fileName: string
  model?: string
}

class LLMService {
  private apiKey: string
  private defaultModel: string

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || ""
    this.defaultModel = process.env.OPENAI_MODEL || "gpt-4o-mini"
  }

  async generateNotes({ file, fileName, model }: GenerateNotesRequest): Promise<string> {
    const selectedModel = model || this.defaultModel

    if (!this.apiKey) {
      throw new Error("OpenAI API key not configured")
    }

    try {
      // Create FormData for file upload
      const formData = new FormData()
      formData.append("file", file)
      formData.append("purpose", "assistants")

      // Upload file to OpenAI
      const uploadResponse = await fetch("https://api.openai.com/v1/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: formData,
      })

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json().catch(() => ({}))
        throw new Error(`File upload failed: ${uploadResponse.status} - ${errorData.error?.message || "Unknown error"}`)
      }

      const uploadData = await uploadResponse.json()
      const fileId = uploadData.id

      // Use the uploaded file with chat completions
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content:
                "You are an expert note-taking assistant. Create comprehensive, well-structured notes from the provided document content.",
            },
            {
              role: "user",
              content: `Please analyze the uploaded file "${fileName}" and create comprehensive, well-structured notes.

Instructions:
- Create clear, organized notes with proper headings and bullet points
- Identify key concepts, definitions, and important information
- Summarize main ideas and supporting details
- Use markdown formatting for better readability
- Include any formulas, examples, or important quotes
- Make the notes suitable for studying and review

Please generate comprehensive notes based on the document content.`,
            },
          ],
          temperature: 0.7,
          max_tokens: 2000,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(
          `OpenAI API error: ${response.status} ${response.statusText} - ${errorData.error?.message || "Unknown error"}`,
        )
      }

      const data: OpenAIResponse = await response.json()

      // Clean up uploaded file
      try {
        await fetch(`https://api.openai.com/v1/files/${fileId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        })
      } catch (cleanupError) {
        console.warn("Failed to cleanup uploaded file:", cleanupError)
      }

      return data.choices[0]?.message?.content?.trim() || "No notes generated"
    } catch (error) {
      console.error("Error calling OpenAI API:", error)
      throw new Error("Failed to generate notes with AI")
    }
  }

  async checkConnection(): Promise<boolean> {
    if (!this.apiKey) {
      return false
    }

    try {
      const response = await fetch("https://api.openai.com/v1/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      })
      return response.ok
    } catch (error) {
      console.error("OpenAI connection check failed:", error)
      return false
    }
  }

  async getAvailableModels(): Promise<string[]> {
    if (!this.apiKey) {
      return [this.defaultModel]
    }

    try {
      const response = await fetch("https://api.openai.com/v1/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      })

      if (!response.ok) {
        throw new Error("Failed to fetch models")
      }

      const data = await response.json()
      const chatModels =
        data.data
          ?.filter((model: any) => model.id.includes("gpt") && !model.id.includes("instruct"))
          .map((model: any) => model.id) || []

      return chatModels.length > 0 ? chatModels : [this.defaultModel]
    } catch (error) {
      console.error("Error fetching models:", error)
      return [this.defaultModel]
    }
  }
}

export const llmService = new LLMService()
export default llmService
