import type { AgentConfig, Call, CallWithResult } from "./types"
import { RetellApiClient } from "./retell-api"

const API_BASE = "/api"

export class ApiClient {
  // Agent Configurations
  static async getAgentConfigs(): Promise<AgentConfig[]> {
    const response = await fetch(`${API_BASE}/agent-configs`)
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  static async createAgentConfig(config: Omit<AgentConfig, "id" | "created_at" | "updated_at">): Promise<AgentConfig> {
    const response = await fetch(`${API_BASE}/agent-configs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    })
    const result = await response.json()
    if (!result.success) throw new Error(result.error)

    if (config.conversation_flow.use_node_based && config.conversation_flow.node_based_flow) {
      try {
        await RetellApiClient.createCustomAgent({
          name: config.name,
          description: config.system_prompt,
          conversation_flow_config: config.conversation_flow.node_based_flow,
        })
      } catch (error) {
        console.warn("[v0] Failed to sync agent with Retell API:", error)
      }
    }

    return result.data
  }

  static async updateAgentConfig(id: string, config: Partial<AgentConfig>): Promise<AgentConfig> {
    const response = await fetch(`${API_BASE}/agent-configs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config),
    })
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  static async deleteAgentConfig(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/agent-configs/${id}`, {
      method: "DELETE",
    })
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
  }

  // Calls
  static async getCalls(params?: { status?: string; limit?: number; offset?: number }): Promise<CallWithResult[]> {
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set("status", params.status)
    if (params?.limit) searchParams.set("limit", params.limit.toString())
    if (params?.offset) searchParams.set("offset", params.offset.toString())

    const response = await fetch(`${API_BASE}/calls?${searchParams}`)
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  static async getCall(id: string): Promise<CallWithResult> {
    const response = await fetch(`${API_BASE}/calls/${id}`)
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  static async createCall(call: {
    agent_config_id: string
    driver_name: string
    phone_number: string
    load_number: string
  }): Promise<Call> {
    const response = await fetch(`${API_BASE}/calls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(call),
    })
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  static async startCall(callId: string, callData: any): Promise<void> {
    try {
      // Try to start call via Retell API first
      const retellResponse = await RetellApiClient.createPhoneCall(callData.phoneNumber, callData.agentConfigId)

      if (retellResponse.status === "success") {
        // Update local call record with Retell call ID
        const response = await fetch(`${API_BASE}/calls/start`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            callId,
            retellCallId: retellResponse.call_id,
            ...callData,
          }),
        })
        const result = await response.json()
        if (!result.success) throw new Error(result.error)
      } else {
        throw new Error(retellResponse.message || "Failed to start Retell call")
      }
    } catch (error) {
      console.error("[v0] Retell API call failed, falling back to local API:", error)
      // Fallback to original API
      const response = await fetch(`${API_BASE}/calls/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callId, ...callData }),
      })
      const result = await response.json()
      if (!result.success) throw new Error(result.error)
    }
  }

  static async createWebCall(agentConfigId: string): Promise<{ call_url?: string; call_id?: string }> {
    try {
      const retellResponse = await RetellApiClient.createWebCall(agentConfigId)
      if (retellResponse.status === "success") {
        return {
          call_url: retellResponse.call_url,
          call_id: retellResponse.call_id,
        }
      } else {
        throw new Error(retellResponse.message || "Failed to create web call")
      }
    } catch (error) {
      console.error("[v0] Failed to create web call via Retell API:", error)
      throw error
    }
  }

  // Analytics
  static async getAnalytics(days = 30): Promise<any> {
    const response = await fetch(`${API_BASE}/analytics?days=${days}`)
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
    return result.data
  }

  // Webhook simulation
  static async simulateWebhook(
    callId: string,
    data: {
      status: string
      transcript?: string
      extractedData?: Record<string, any>
      summary?: string
      success?: boolean
    },
  ): Promise<void> {
    const response = await fetch(`${API_BASE}/calls/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callId, ...data }),
    })
    const result = await response.json()
    if (!result.success) throw new Error(result.error)
  }

  static async checkRetellHealth(): Promise<{ status: string; service?: string }> {
    try {
      return await RetellApiClient.healthCheck()
    } catch (error) {
      console.error("[v0] Retell API health check failed:", error)
      return { status: "error" }
    }
  }

  static async getRetellAgents(): Promise<any[]> {
    try {
      const response = await RetellApiClient.getAgents()
      return response.agents || []
    } catch (error) {
      console.error("[v0] Failed to get Retell agents:", error)
      return []
    }
  }

  static async createCustomerServiceAgent(): Promise<any> {
    try {
      const response = await RetellApiClient.createCustomerServiceAgent()
      if (response.status === "success") {
        return response.agent
      } else {
        throw new Error(response.message || "Failed to create customer service agent")
      }
    } catch (error) {
      console.error("[v0] Failed to create customer service agent:", error)
      throw error
    }
  }

  static async createDispatchAgent(): Promise<any> {
    try {
      const response = await RetellApiClient.createDispatchAgent()
      if (response.status === "success") {
        return response.agent
      } else {
        throw new Error(response.message || "Failed to create dispatch agent")
      }
    } catch (error) {
      console.error("[v0] Failed to create dispatch agent:", error)
      throw error
    }
  }
}
