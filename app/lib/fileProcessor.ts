import pdfExtractor from "./pdfExtractor"

interface ProcessedFile {
  fileName: string
  content: string
  type: "pdf" | "text"
  metadata?: {
    title?: string
    author?: string
    pages?: number
    size: number
  }
}

class FileProcessor {
  async processFile(file: File): Promise<ProcessedFile> {
    const fileName = file.name
    const fileType = this.getFileType(file)

    if (fileType === "pdf") {
      return await this.processPDF(file)
    } else if (fileType === "text") {
      return await this.processTextFile(file)
    } else {
      throw new Error(`Unsupported file type: ${file.type}`)
    }
  }

  async processMultipleFiles(files: File[]): Promise<ProcessedFile[]> {
    const results: ProcessedFile[] = []

    for (const file of files) {
      try {
        const processed = await this.processFile(file)
        results.push(processed)
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error)
        // Continue processing other files even if one fails
        results.push({
          fileName: file.name,
          content: `Error processing file: ${error instanceof Error ? error.message : "Unknown error"}`,
          type: this.getFileType(file),
          metadata: { size: file.size },
        })
      }
    }

    return results
  }

  private async processPDF(file: File): Promise<ProcessedFile> {
    try {
      const extracted = await pdfExtractor.extractTextFromFile(file)

      return {
        fileName: file.name,
        content: extracted.text,
        type: "pdf",
        metadata: {
          title: extracted.metadata.title,
          author: extracted.metadata.author,
          pages: extracted.metadata.pages,
          size: file.size,
        },
      }
    } catch (error) {
      throw new Error(`Failed to process PDF: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  private async processTextFile(file: File): Promise<ProcessedFile> {
    try {
      const text = await file.text()

      return {
        fileName: file.name,
        content: text,
        type: "text",
        metadata: {
          size: file.size,
        },
      }
    } catch (error) {
      throw new Error(`Failed to process text file: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  private getFileType(file: File): "pdf" | "text" {
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      return "pdf"
    } else if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
      return "text"
    } else {
      throw new Error(`Unsupported file type: ${file.type}`)
    }
  }

  combineContent(processedFiles: ProcessedFile[]): string {
    return processedFiles
      .map((file) => {
        const header = `\n=== ${file.fileName} ===\n`
        const metadata = file.metadata?.pages ? `(${file.metadata.pages} pages)\n` : "\n"
        return header + metadata + file.content
      })
      .join("\n\n")
  }
}

export const fileProcessor = new FileProcessor()
export default fileProcessor
