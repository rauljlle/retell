import os

from retell import Retell

# Initialize Retell client with error handling
try:
    retell_client = Retell(api_key=os.getenv("RETELL_API_KEY"))
except KeyError:
    print("⚠️  RETELL_API_KEY not found in environment variables")
    retell_client = None

emergency_flow =   {
            "id": "emergency_node",
            "type": "extract_dv",
            "global_node": True,  # This makes it accessible from any node
            "transition_condition": {
                "type": "prompt",
                "prompt": "Driver mentions emergency, accident, breakdown, medical emergency, or needs immediate help"
            },
            "instruction": {
                "type": "prompt", 
                "text": "I understand this is an emergency. Let me gather some critical information quickly. First, is everyone safe?"
            },
            "variables": [
                {
                    "name": "emergency_type",
                    "type": "enum",
                    "options": ["Accident", "Breakdown", "Medical", "Other"],
                    "description": "Type of emergency reported"
                },
                {
                    "name": "safety_status", 
                    "type": "text",
                    "description": "Driver's confirmation of safety status"
                },
                {
                    "name": "injury_status",
                    "type": "text", 
                    "description": "Information about any injuries"
                },
                {
                    "name": "emergency_location",
                    "type": "text",
                    "description": "Exact location of the emergency"
                },
                {
                    "name": "load_secure",
                    "type": "boolean",
                    "description": "Whether the load is secure"
                }
            ],
            "edges": [
                {
                    "id": "escalate_emergency",
                    "destination_node_id": "human_escalation"
                }
            ]
        }
        

def create_dispatch_agent():
    """
    Creates a dispatch agent for driver check-ins
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    # Create conversation flow
    conversation_flow = retell_client.conversation_flow.create(
        global_prompt="You are a dispatch agent calling drivers for load check-ins. Be professional and gather all required information.",
        start_node_id="initial_check_in",
        nodes=[
            emergency_flow,
            {
                "id": "initial_check_in",
                "type": "conversation",
                "instruction": {
                    "type": "prompt",
                    "text": "Hi {{driver_name}}, this is Dispatch with a check call on load {{load_number}}. Can you give me an update on your status?"
                },
                "edges": [
                    {
                        "id": "edge_driving",
                        "transition_condition": {
                            "type": "prompt",
                            "prompt": "Driver indicates they are currently driving or in transit"
                        },
                        "destination_node_id": "in_transit_node"
                    },
                    {
                        "id": "edge_arrived", 
                        "transition_condition": {
                            "type": "prompt",
                            "prompt": "Driver indicates they have arrived at destination"
                        },
                        "destination_node_id": "arrival_node"
                    }
                ]
            },
            {
                "id": "in_transit_node",
                "type": "extract_dv",
                "variables": [
                    {"name": "current_location", "type": "text", "description": "Driver's current location"},
                    {"name": "eta", "type": "text", "description": "Estimated time of arrival"},
                    {"name": "delay_reason", "type": "enum", "options": ["Heavy Traffic", "Weather", "None", "Other"]}
                ],
                "edges": [{"id": "edge_complete", "destination_node_id": "call_summary"}]
            },
            {
                "id": "arrival_node",
                "type": "extract_dv", 
                "variables": [
                    {"name": "unloading_status", "type": "enum", "options": ["In Door", "Waiting for Lumper", "Detention", "Completed"]},
                    {"name": "pod_reminder_acknowledged", "type": "boolean", "description": "Whether driver acknowledged POD reminder"}
                ],
                "edges": [{"id": "edge_complete", "destination_node_id": "call_summary"}]
            },
            {
                "id": "call_summary",
                "type": "conversation",
                "instruction": {
                    "type": "prompt",
                    "text": "Thank you for the update. Is there anything else you need assistance with?"
                },
                "edges": [{"id": "edge_end", "destination_node_id": "end_call"}]
            },
            {
                "id": "end_call",
                "type": "end"
            }
        ],
        default_dynamic_variables={
            "driver_name": "Driver",
            "load_number": "Unknown"
        }
    )
    
    # Create agent using conversation flow
    agent = retell_client.agent.create(
        name="Dispatch Agent",
        description="Professional dispatch agent for driver check-ins and load updates",
        llm_websocket_url="wss://api.retellai.com/v1/agent/llm-websocket",
        voice_id="11labs-Adrian",
        conversation_flow_id=conversation_flow.id,
        webhook_url=f"{os.getenv('BASE_URL', 'http://localhost:8000')}/retell/calling-events"
    )
    
    return agent


def create_customer_service_agent():
    """
    Creates a customer service agent
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    conversation_flow = retell_client.conversation_flow.create(
        global_prompt="You are a friendly customer service agent. Be empathetic and helpful.",
        start_node_id="greeting",
        nodes=[
            emergency_flow,
            {
                "id": "greeting",
                "type": "conversation",
                "instruction": {
                    "type": "prompt",
                    "text": "Hello! Thank you for calling. How can I help you today?"
                },
                "edges": [
                    {
                        "id": "edge_issue",
                        "transition_condition": {
                            "type": "prompt",
                            "prompt": "Customer describes a problem or issue"
                        },
                        "destination_node_id": "issue_resolution"
                    },
                    {
                        "id": "edge_inquiry",
                        "transition_condition": {
                            "type": "prompt",
                            "prompt": "Customer asks a general question or inquiry"
                        },
                        "destination_node_id": "general_inquiry"
                    }
                ]
            },
            {
                "id": "issue_resolution",
                "type": "extract_dv",
                "variables": [
                    {"name": "issue_type", "type": "enum", "options": ["Technical", "Billing", "Service", "Other"]},
                    {"name": "urgency", "type": "enum", "options": ["Low", "Medium", "High", "Critical"]},
                    {"name": "contact_preference", "type": "enum", "options": ["Call Back", "Email", "Text"]}
                ],
                "edges": [{"id": "edge_resolve", "destination_node_id": "resolution_summary"}]
            },
            {
                "id": "general_inquiry",
                "type": "conversation",
                "instruction": {
                    "type": "prompt",
                    "text": "I'd be happy to help with that. Let me get some information to assist you better."
                },
                "edges": [{"id": "edge_answer", "destination_node_id": "resolution_summary"}]
            },
            {
                "id": "resolution_summary",
                "type": "conversation",
                "instruction": {
                    "type": "prompt",
                    "text": "Thank you for the information. Is there anything else I can help you with today?"
                },
                "edges": [{"id": "edge_end", "destination_node_id": "end_call"}]
            },
            {
                "id": "end_call",
                "type": "end"
            }
        ]
    )
    
    agent = retell_client.agent.create(
        name="Customer Service Agent",
        description="Friendly customer service agent for general inquiries and issue resolution",
        llm_websocket_url="wss://api.retellai.com/v1/agent/llm-websocket",
        voice_id="11labs-Adrian",
        conversation_flow_id=conversation_flow.id,
        webhook_url=f"{os.getenv('BASE_URL', 'http://localhost:8000')}/retell/calling-events"
    )
    
    return agent


def list_agents():
    """
    List all available agents
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    agents = retell_client.agent.list()
    return agents


def get_agent(agent_id: str):
    """
    Get information for a specific agent
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    agent = retell_client.agent.get(agent_id)
    return agent


def delete_agent(agent_id: str):
    """
    Delete an agent
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    retell_client.agent.delete(agent_id)
    return {"message": f"Agent {agent_id} deleted successfully"}


def create_custom_agent(name: str, description: str, conversation_flow_config: dict):
    """
    Create a custom agent with conversation flow configuration
    """
    if not retell_client:
        raise Exception("Retell client not configured")
    
    # Create conversation flow
    conversation_flow = retell_client.conversation_flow.create(**conversation_flow_config)
    
    # Create agent
    agent = retell_client.agent.create(
        name=name,
        description=description,
        llm_websocket_url="wss://api.retellai.com/v1/agent/llm-websocket",
        voice_id="11labs-Adrian",
        conversation_flow_id=conversation_flow.id,
        webhook_url=f"{os.getenv('BASE_URL', 'http://localhost:8000')}/retell/calling-events"
    )
    
    return agent