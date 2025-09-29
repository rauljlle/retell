export interface AgentConfig {
  id: string
  name: string
  system_prompt: string
  conversation_flow: {
    greeting?: string
    questions?: string[]
    closing?: string
    node_based_flow?: NodeBasedConversationFlow
    use_node_based?: boolean
  }
  voice_settings: {
    voice?: string
    speed?: string
    language?: string
  }
  created_at: string
  updated_at: string
}

export interface Call {
  id: string
  agent_config_id: string
  driver_name: string
  phone_number: string
  load_number: string
  status: "pending" | "in_progress" | "completed" | "failed"
  started_at?: string
  completed_at?: string
  created_at: string
}

export interface CallResult {
  id: string
  call_id: string
  transcript?: string
  extracted_data: Record<string, any>
  summary?: string
  success: boolean
  created_at: string
}

export interface CallWithResult extends Call {
  call_results?: CallResult[]
  agent_configs?: AgentConfig
}

export interface ConversationNode {
  id: string
  type: "conversation" | "extract_dv" | "end"
  instruction?: {
    type: "prompt"
    text: string
  }
  variables?: Array<{
    name: string
    type: "text" | "enum" | "boolean"
    description: string
    options?: string[]
  }>
  edges?: ConversationEdge[]
}

export interface ConversationEdge {
  id: string
  transition_condition?: {
    type: "prompt"
    prompt: string
  }
  destination_node_id: string
}

export interface NodeBasedConversationFlow {
  global_prompt: string
  start_node_id: string
  nodes: ConversationNode[]
  default_dynamic_variables?: Record<string, string>
}

export interface RetellAgent {
  agent_id: string
  name: string
  description: string
  voice_id: string
  conversation_flow_config?: NodeBasedConversationFlow
}

export interface RetellCall {
  call_id: string
  agent_id: string
  status: "pending" | "in_progress" | "completed" | "failed"
  duration?: number
  transcript?: string
  analysis?: {
    sentiment?: string
    key_points?: string[]
  }
  from_number?: string
  to_number?: string
  call_url?: string
}

export interface RetellWebhookEvent {
  event: string
  call: RetellCall
  event_type: string
  data?: {
    transcript?: string
    analysis?: string
  }
}

export interface RetellApiResponse<T = any> {
  status: "success" | "error"
  message?: string
  data?: T
  agent?: RetellAgent
  agents?: RetellAgent[]
  call?: RetellCall
  call_id?: string
  agent_id?: string
  call_url?: string
  from_number?: string
  to_number?: string
}
