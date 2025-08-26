// app/lib/pdfExtractor.ts
import 'server-only'

import { Buffer } from "buffer"

export interface ExtractedContent {
  text: string
  perPage: string[]
  metadata: {
    title?: string
    author?: string
    subject?: string
    keywords?: string
    producer?: string
    creator?: string
    pages: number
    creationDate?: Date
    modDate?: Date
    version?: string
  }
}

export interface ExtractOptions {
  password?: string
  /** Hard stop for parsing work (ms). Default 30s. */
  timeoutMs?: number
  /** Limit the number of pages parsed (useful for previews). */
  maxPages?: number
  /** Collapse whitespace and tidy line breaks. Default true. */
  normalizeWhitespace?: boolean
  /** Keep rough layout by preserving more line breaks. Default false. */
  keepLayout?: boolean
}

class PDFExtractionError extends Error {
  code:
    | "LIB_UNAVAILABLE"
    | "INVALID_PDF"
    | "EMPTY_FILE"
    | "TOO_LARGE"
    | "TIMEOUT"
    | "UNKNOWN"
  constructor(message: string, code: PDFExtractionError["code"] = "UNKNOWN") {
    super(message)
    this.name = "PDFExtractionError"
    this.code = code
  }
}

function parsePdfDate(s?: string): Date | undefined {
  if (!s) return undefined
  // Handles strings like "D:20240716 123456+05'30'" or "D:20240716123456Z"
  const m = s.match(
    /^D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Z+\-])?(\d{2})?'?(\d{2})?'?/
  )
  if (!m) {
    // Sometimes libraries already normalize to ISO; let Date try.
    const d = new Date(s)
    return isNaN(d.getTime()) ? undefined : d
  }
  const [
    _,
    Y,
    Mo = "01",
    D = "01",
    H = "00",
    Mi = "00",
    S = "00",
    tz = "Z",
    tzh = "00",
    tzm = "00",
  ] = m
  const iso = `${Y}-${Mo}-${D}T${H}:${Mi}:${S}${
    tz === "Z" ? "Z" : `${tz}${tzh}:${tzm}`
  }`
  const d = new Date(iso)
  return isNaN(d.getTime()) ? undefined : d
}

/** Heuristic cleanup for text blocks */
function cleanText(
  s: string,
  { normalizeWhitespace = true, keepLayout = false }: Required<Pick<ExtractOptions, "normalizeWhitespace" | "keepLayout">>
): string {
  let t = s
  // Fix common PDF line-break hyphenation (word-\nwrap → wordwrap)
  t = t.replace(/(\w)-\n(\w)/g, "$1$2")
  // Convert Windows newlines just in case
  t = t.replace(/\r\n/g, "\n")
  if (normalizeWhitespace) {
    // If keepLayout, keep single newlines; otherwise condense multiple newlines
    if (!keepLayout) {
      t = t.replace(/\n{3,}/g, "\n\n") // collapse huge blank gaps
    }
    // Collapse long runs of spaces/tabs
    t = t.replace(/[ \t]{2,}/g, " ")
    // Trim trailing spaces on lines
    t = t.replace(/[ \t]+\n/g, "\n")
  }
  return t.trim()
}

export class PDFExtractor {
  private async getPdfParse() {
    try {
      const mod = await import("pdf-parse")
      return (mod as any).default || mod
    } catch (err) {
      return null
    }
  }

  private async getPdfJs() {
    try {
      // pdfjs-dist v4 exports ESM with named exports like getDocument.
      // This dynamic import stays server-side due to 'server-only'.
      const pdfjs = await import("pdfjs-dist")
      // Some environments want explicit worker; Node generally doesn’t need it.
      // If you hit worker warnings, uncomment:
      // const worker = await import("pdfjs-dist/build/pdf.worker.mjs")
      // ;(pdfjs as any).GlobalWorkerOptions.workerSrc = worker
  
      return pdfjs
    } catch (err) {
      console.warn("pdfjs-dist not available:", err)
      return null
    }
  }  

  private validatePDF(buffer: Buffer): boolean {
    try {
      if (!buffer || buffer.length < 4) return false
      // Some PDFs have BOM or junk bytes before header—scan first 1KB
      const head = buffer.subarray(0, Math.min(buffer.length, 1024)).toString("latin1")
      return head.includes("%PDF-")
    } catch {
      return false
    }
  }

  /** Core method — uses pdf-parse when available; falls back to pdfjs-dist */
  async extractText(
    buffer: Buffer,
    opts: ExtractOptions = {}
  ): Promise<ExtractedContent> {
    const {
      password,
      timeoutMs = 30_000,
      maxPages,
      normalizeWhitespace = true,
      keepLayout = false,
    } = opts

    if (!buffer || buffer.length === 0) {
      throw new PDFExtractionError("PDF file is empty", "EMPTY_FILE")
    }
    // 50 MB safety (aligning with your file path)
    if (buffer.length > 50 * 1024 * 1024) {
      throw new PDFExtractionError("PDF file is too large (max 50MB)", "TOO_LARGE")
    }
    if (!this.validatePDF(buffer)) {
      throw new PDFExtractionError("Invalid PDF file format", "INVALID_PDF")
    }

    const deadline = Date.now() + timeoutMs
    const withTimeout = async <T>(p: Promise<T>): Promise<T> => {
      const remain = deadline - Date.now()
      if (remain <= 0) throw new PDFExtractionError("Operation timed out", "TIMEOUT")
      return Promise.race<T>([
        p,
        new Promise<T>((_, rej) =>
          setTimeout(() => rej(new PDFExtractionError("Operation timed out", "TIMEOUT")), remain)
        ),
      ])
    }

    // Preferred path: pdf-parse (fast & simple)
    const pdfParse = await this.getPdfParse()
    if (pdfParse) {
      try {
        console.log("[v1] Using pdf-parse, buffer size:", buffer.length)
        const pagerender = (pageData: any) =>
          pageData.getTextContent().then((tc: any) => {
            // Rebuild text per page preserving line breaks reasonably
            const lines: string[] = []
            let currentLineY: number | null = null
            let line: string[] = []
            for (const item of tc.items) {
              const str = item.str ?? ""
              const y = item.transform?.[5] ?? item.transform?.[5]
              // new line if y changes significantly (PDF coordinate system)
              if (currentLineY !== null && Math.abs(y - currentLineY) > 2) {
                lines.push(line.join(" "))
                line = []
              }
              currentLineY = y
              line.push(str)
            }
            if (line.length) lines.push(line.join(" "))
            const pageText = lines.join("\n")
            return cleanText(pageText, { normalizeWhitespace, keepLayout })
          })

        const data = await withTimeout(
          pdfParse(buffer, {
            max: typeof maxPages === "number" ? maxPages : undefined,
            pagerender,
            version: "v2", // prefer new pipeline if available
            password,
          })
        )

        const perPage: string[] = (data?.text ? data.text.split(/\n?\f\n?/) : []) // pdf-parse sometimes inserts form feed
          .map((t: string) => cleanText(t, { normalizeWhitespace, keepLayout }))
          .filter((t: string) => t.length > 0)

        // If pagerender provided, pdf-parse's .text is already global; ensure we have perPage:
        if (perPage.length === 0 && Array.isArray(data?.metadata?._pdf_pages_text)) {
          // not standard, but keeping a hook if customization stores it
        }

        const text =
          cleanText(data.text || perPage.join("\n\n"), {
            normalizeWhitespace,
            keepLayout,
          }) || ""

        const pages =
          typeof data.numpages === "number"
            ? (maxPages ? Math.min(data.numpages, maxPages) : data.numpages)
            : perPage.length || 0

        return {
          text,
          perPage: perPage.length ? perPage : (text ? [text] : []),
          metadata: {
            title: data.info?.Title,
            author: data.info?.Author,
            subject: data.info?.Subject,
            keywords: data.info?.Keywords,
            producer: data.info?.Producer,
            creator: data.info?.Creator,
            pages,
            creationDate: parsePdfDate(data.info?.CreationDate),
            modDate: parsePdfDate(data.info?.ModDate),
            version: data.version || undefined,
          },
        }
      } catch (err: any) {
        console.warn("[v1] pdf-parse failed, attempting pdfjs fallback:", err?.message || err)
      }
    }

    // Fallback path: pdfjs-dist (best effort)
    const pdfjs = await this.getPdfJs()
    if (!pdfjs) {
      throw new PDFExtractionError(
        "PDF parsing library not available (pdf-parse/pdfjs-dist missing)",
        "LIB_UNAVAILABLE"
      )
    }

    console.log("[v1] Using pdfjs-dist fallback")
    const loadingTask = pdfjs.getDocument({
      data: buffer,
      password,
      useSystemFonts: true,
    })

    try {
      const doc = await withTimeout(loadingTask.promise)
      const pageCount = doc.numPages
      const take = maxPages ? Math.min(pageCount, maxPages) : pageCount

      const perPage: string[] = []
      for (let i = 1; i <= take; i++) {
        const page = await withTimeout(doc.getPage(i))
        const content = await withTimeout(page.getTextContent())
        const lines: string[] = []
        let currentLineY: number | null = null
        let line: string[] = []
        for (const item of content.items as any[]) {
          const str = item.str ?? ""
          const y = item.transform?.[5] ?? item.transform?.[5]
          if (currentLineY !== null && Math.abs(y - currentLineY) > 2) {
            lines.push(line.join(" "))
            line = []
          }
          currentLineY = y
          line.push(str)
        }
        if (line.length) lines.push(line.join(" "))

        const pageText = cleanText(lines.join("\n"), { normalizeWhitespace, keepLayout })
        if (pageText) perPage.push(pageText)
      }

      const meta = await withTimeout(doc.getMetadata().catch(() => ({ info: {}, metadata: {} })))
      const info = (meta as any)?.info || {}

      return {
        text: cleanText(perPage.join("\n\n"), { normalizeWhitespace, keepLayout }),
        perPage,
        metadata: {
          title: info?.Title,
          author: info?.Author,
          subject: info?.Subject,
          keywords: info?.Keywords,
          producer: info?.Producer,
          creator: info?.Creator,
          pages: take,
          creationDate: parsePdfDate(info?.CreationDate),
          modDate: parsePdfDate(info?.ModDate),
          version: undefined,
        },
      }
    } catch (err: any) {
      if (err instanceof PDFExtractionError) throw err
      const msg = typeof err?.message === "string" ? err.message : String(err)
      if (/password|encrypted/i.test(msg)) {
        throw new PDFExtractionError("Encrypted PDF: password required or incorrect", "INVALID_PDF")
      }
      if (/timed out|timeout/i.test(msg)) {
        throw new PDFExtractionError("Operation timed out", "TIMEOUT")
      }
      throw new PDFExtractionError(`PDF extraction failed: ${msg}`, "UNKNOWN")
    }
  }

  async extractTextFromFile(file: File, opts: ExtractOptions = {}): Promise<ExtractedContent> {
    console.log("[v1] Processing PDF file:", file.name, "size:", file.size)
    if (file.size === 0) throw new PDFExtractionError("PDF file is empty", "EMPTY_FILE")
    if (file.size > 50 * 1024 * 1024)
      throw new PDFExtractionError("PDF file is too large (max 50MB)", "TOO_LARGE")
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    console.log("[v1] File converted to buffer, size:", buffer.length)
    return this.extractText(buffer, opts)
  }

  async getTextPreview(buffer: Buffer, maxLength = 500, opts: ExtractOptions = {}): Promise<string> {
    try {
      const extracted = await this.extractText(buffer, { ...opts, maxPages: opts.maxPages ?? 3 })
      const text = extracted.text
      if (text.length <= maxLength) return text
      // Prefer preview of first non-empty paragraph
      const firstPara = (text.split(/\n{2,}/).find(p => p.trim().length > 0) || text).trim()
      const slice = firstPara.slice(0, maxLength)
      return slice + (slice.length < firstPara.length ? "…" : "")
    } catch (error) {
      console.error("[v1] Error generating PDF preview:", error)
      return "Unable to generate preview"
    }
  }
}

export const pdfExtractor = new PDFExtractor()
export default pdfExtractor
