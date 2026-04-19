// Mock next/server for testing
export class NextRequest extends Request {
  constructor(input: string | URL, init?: RequestInit) {
    super(input, init)
  }
}

export const NextResponse = {
  json: (data: unknown, init?: ResponseInit): Response => {
    return new Response(JSON.stringify(data), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    })
  },
}
