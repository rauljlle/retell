import json
import os
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from retell import Retell

# Import agent management functions
from retell_agents import (create_custom_agent, create_customer_service_agent,
                           create_dispatch_agent, delete_agent, get_agent,
                           list_agents)

# Initialize Retell client with error handling
try:
    retell = Retell(api_key=os.getenv("RETELL_API_KEY"))
except KeyError:
    print("⚠️  RETELL_API_KEY not found in environment variables")
    retell = None

# Create router for Retell routes
router = APIRouter(prefix="/retell", tags=["Retell AI"])


@router.post("/calling-events")
async def calling_events_webhook(request: Request):
    """
    Webhook to receive call events from Retell AI
    """
    try:
        payload = await request.json()
        
        # Check if Retell client is configured
        if not retell:
            return JSONResponse(
                status_code=500,
                content={"message": "Retell client not configured"}
            )
        
        # Verify webhook signature
        valid_signature = retell.verify(
            json.dumps(payload, separators=(",", ":"), ensure_ascii=False),
            api_key=str(os.environ["RETELL_API_KEY"]),
            signature=str(request.headers.get("X-Retell-Signature")),
        )
        
        if not valid_signature:
            return JSONResponse(status_code=401, content={"message": "Unauthorized"})
     
        event = payload["event"]
        call = payload["call"]
        
        
        # Log received event
        print(f"📞 Call event received: {event} \n")
        
        # Validate required fields
        
        # Process different event types
        event_type = payload.get("event_type") or event
        data = payload.get("data", {})
        
        # Example processing based on event type
        if event_type == "call_started":
            print(f"🔔 Call started: {data}")
        elif event_type == "call_ended":
            print(f"📞 Call ended: {data}")
        elif event_type == "call_answered":
            print(f"✅ Call answered: {data}")
        elif event_type == "call_missed":
            print(f"❌ Call missed: {data}")
        elif event_type == "call_analyzed":
            print(f"📝 Call analyzed: {data}")
            print(f"\n - \n {payload['call']['call_analysis']}")
        else:
            print(f"ℹ️  Unknown event: {event_type}")
        
        # Return success response
        return {
            "status": "success",
            "message": "Call event processed successfully",
            "event_type": event_type,
            "received_at": datetime.now().isoformat()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error processing webhook: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing webhook: {str(e)}"
        )


@router.get("/health")
async def retell_health_check():
    """
    Health check specific to Retell module
    """
    return {
        "status": "healthy", 
        "service": "Retell AI Webhooks",
        "api_key_configured": bool(os.getenv("RETELL_API_KEY"))
    }



@router.get("/agents")
async def list_agents_endpoint():
    """
    List all available agents
    """
    try:
        agents = list_agents()
        return {
            "status": "success",
            "agents": agents
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error listing agents: {str(e)}"
        )


@router.get("/agents/{agent_id}")
async def get_agent_endpoint(agent_id: str):
    """
    Get information for a specific agent
    """
    try:
        agent = get_agent(agent_id)
        return {
            "status": "success",
            "agent": agent
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching agent: {str(e)}"
        )


@router.delete("/agents/{agent_id}")
async def delete_agent_endpoint(agent_id: str):
    """
    Delete an agent
    """
    try:
        result = delete_agent(agent_id)
        return {
            "status": "success",
            "message": result["message"]
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting agent: {str(e)}"
        )


@router.post("/agents/customer-service")
async def create_customer_service_agent_endpoint():
    """
    Create a customer service agent with predefined configuration
    """
    try:
        agent = create_customer_service_agent()
        return {
            "status": "success",
            "message": "Customer service agent created successfully",
            "agent": agent
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating customer service agent: {str(e)}"
        )

@router.post("/agents/dispatch")
async def create_dispatch_agent_endpoint():
    """
    Create a dispatch agent with predefined configuration
    """
    try:
        agent = create_dispatch_agent()
        return {
            "status": "success",
            "message": "Dispatch agent created successfully",
            "agent": agent
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating dispatch agent: {str(e)}"
        )

@router.post("/agents/custom")
async def create_custom_agent_endpoint(agent_config: dict):
    """
    Create a custom agent with conversation flow configuration
    """
    try:
        name = agent_config.get("name")
        description = agent_config.get("description")
        conversation_flow_config = agent_config.get("conversation_flow_config", {})
        
        if not name or not description:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Name and description are required"
            )
        
        agent = create_custom_agent(name, description, conversation_flow_config)
        return {
            "status": "success",
            "message": "Custom agent created successfully",
            "agent": agent
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating custom agent: {str(e)}"
        )


@router.post("/calls/web")
async def create_web_call(agent_id: str):
    """
    Create a web call using the specified agent
    """
    try:
        # Check if Retell client is configured
        if not retell:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Retell client not configured"
            )
        
        # Check if agent exists
        try:
            agent = get_agent(agent_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Agent with ID {agent_id} not found"
            )
        
        # Create the web call
        web_call_response = retell.call.create_web_call(
            agent_id=agent_id,
        )
        
        return {
            "status": "success",
            "message": "Web call created successfully",
            "call_id": web_call_response.call_id,
            "agent_id": web_call_response.agent_id,
            "call_url": web_call_response.call_url
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating web call: {str(e)}"
        )


@router.post("/calls/phone")
async def create_phone_call(phone_number: str, agent_id: str):
    """
    Create a phone call using the specified agent
    """
    try:
        # Check if Retell client is configured
        if not retell:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Retell client not configured"
            )
        
        # Check if agent exists
        try:
            agent = get_agent(agent_id)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Agent with ID {agent_id} not found"
            )
        
        

        # Create the phone call
        phone_call_response = retell.call.create_phone_call(
            from_number=os.getenv("RETELL_NUMBER"),
            to_number=phone_number,
            agent_id=agent_id,
        )
        
        return {
            "status": "success",
            "message": "Phone call created successfully",
            "call_id": phone_call_response.call_id,
            "agent_id": phone_call_response.agent_id,
            "from_number": phone_call_response.from_number,
            "to_number": phone_call_response.to_number
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating phone call: {str(e)}"
        )


@router.get("/calls/{call_id}")
async def get_call_details(call_id: str):
    """
    Get details for a specific call
    """
    try:
        # Check if Retell client is configured
        if not retell:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Retell client not configured"
            )
        
        # Get call details
        call_details = retell.call.get(call_id)
        
        return {
            "status": "success",
            "call": call_details
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching call details: {str(e)}"
        )