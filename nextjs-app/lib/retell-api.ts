import type { RetellAgent, RetellCall, RetellApiResponse, NodeBasedConversationFlow } from "./types"

export class RetellApiClient {
  private static baseUrl = process.env.NEXT_PUBLIC_RETELL_API_URL || "http://localhost:8000"

  private static async makeRequest(endpoint: string, options?: RequestInit): Promise<any> {
    try {
      console.log(`[v0] Making request to: ${this.baseUrl}${endpoint}`)

      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      })

      console.log(`[v0] Response status: ${response.status} ${response.statusText}`)
      console.log(`[v0] Response content-type: ${response.headers.get("content-type")}`)

      const contentType = response.headers.get("content-type")
      const isJson = contentType && contentType.includes("application/json")

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`

        if (isJson) {
          try {
            const errorData = await response.json()
            errorMessage = errorData.message || errorData.error || errorMessage
          } catch (e) {
            // If JSON parsing fails, use the status text
          }
        } else {
          // If it's HTML or other content, provide helpful guidance
          const errorText = await response.text()
          console.log(`[v0] Non-JSON error response:`, errorText.substring(0, 200))

          if (errorText.includes("<!DOCTYPE")) {
            errorMessage = `API server returned HTML instead of JSON. This usually means:
• The API server is not running at ${this.baseUrl}
• The URL is incorrect (pointing to a web server instead of API)
• The endpoint ${endpoint} doesn't exist on the API server

Please check:
1. Is your API server running?
2. Is NEXT_PUBLIC_RETELL_API_URL set correctly?
3. Does the API server have the ${endpoint} endpoint?`
          }
        }

        throw new Error(errorMessage)
      }

      if (!isJson) {
        const responseText = await response.text()
        console.log(`[v0] Non-JSON response:`, responseText.substring(0, 200))
        throw new Error(`Expected JSON response but got ${contentType || "unknown content type"}. 
This usually means the API server is not configured correctly.
Response preview: ${responseText.substring(0, 100)}...`)
      }

      return response.json()
    } catch (error) {
      console.error(`[v0] Retell API request failed for ${endpoint}:`, error)
      throw error
    }
  }

  // Health checks
  static async healthCheck(): Promise<{ status: string; service: string }> {
    if (!process.env.NEXT_PUBLIC_RETELL_API_URL) {
      throw new Error("NEXT_PUBLIC_RETELL_API_URL environment variable is not set")
    }
    return this.makeRequest("/health")
  }

  static async retellHealthCheck(): Promise<{ status: string }> {
    return this.makeRequest("/retell/health")
  }

  // Agent management
  static async getAgents(): Promise<RetellApiResponse<RetellAgent[]>> {
    return this.makeRequest("/retell/agents")
  }

  static async getAgent(agentId: string): Promise<RetellApiResponse<RetellAgent>> {
    return this.makeRequest(`/retell/agents/${agentId}`)
  }

  static async deleteAgent(agentId: string): Promise<RetellApiResponse> {
    return this.makeRequest(`/retell/agents/${agentId}`, {
      method: "DELETE",
    })
  }

  static async createCustomAgent(agentData: {
    name: string
    description: string
    conversation_flow_config: NodeBasedConversationFlow
  }): Promise<RetellApiResponse<RetellAgent>> {
    return this.makeRequest("/retell/agents/custom", {
      method: "POST",
      body: JSON.stringify(agentData),
    })
  }

  // Specialized agent creation endpoints
  static async createCustomerServiceAgent(): Promise<RetellApiResponse<RetellAgent>> {
    return this.makeRequest("/retell/agents/customer-service", {
      method: "POST",
    })
  }

  static async createDispatchAgent(): Promise<RetellApiResponse<RetellAgent>> {
    return this.makeRequest("/retell/agents/dispatch", {
      method: "POST",
    })
  }

  // Call management
  static async createWebCall(agentId: string): Promise<RetellApiResponse> {
    return this.makeRequest("/retell/calls/web", {
      method: "POST",
      body: JSON.stringify({ agent_id: agentId }),
    })
  }

  static async createPhoneCall(phoneNumber: string, agentId: string): Promise<RetellApiResponse> {
    return this.makeRequest("/retell/calls/phone", {
      method: "POST",
      body: JSON.stringify({ phone_number: phoneNumber, agent_id: agentId }),
    })
  }

  static async getCall(callId: string): Promise<RetellApiResponse<RetellCall>> {
    return this.makeRequest(`/retell/calls/${callId}`)
  }

  // Webhook handler (for receiving events from Retell AI)
  static async handleWebhook(eventData: any): Promise<void> {
    // This would typically be handled by your backend
    console.log("[v0] Received webhook event:", eventData)
  }

  static isConfigured(): boolean {
    return !!process.env.NEXT_PUBLIC_RETELL_API_URL
  }

  static getConfigurationError(): string | null {
    if (!process.env.NEXT_PUBLIC_RETELL_API_URL) {
      return "NEXT_PUBLIC_RETELL_API_URL environment variable is not set"
    }
    return null
  }

  static getConfigurationStatus(): {
    configured: boolean
    url?: string
    error?: string
    suggestions: string[]
  } {
    const url = process.env.NEXT_PUBLIC_RETELL_API_URL

    if (!url) {
      return {
        configured: false,
        error: "NEXT_PUBLIC_RETELL_API_URL environment variable is not set",
        suggestions: [
          "Add NEXT_PUBLIC_RETELL_API_URL to your environment variables",
          "Set it to your API server URL (e.g., https://your-api.com or http://localhost:8000)",
          "Make sure your API server is running and accessible",
        ],
      }
    }

    return {
      configured: true,
      url,
      suggestions: [
        "Ensure your API server is running",
        "Check that the /health endpoint exists",
        "Verify the API server returns JSON responses",
      ],
    }
  }
}
