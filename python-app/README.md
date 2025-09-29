# Agent Calling API

FastAPI for managing AI agents and calls using Retell AI.

## 📋 Overview

This application provides a REST API to create and manage AI agents that can make phone and web calls, with integration to Retell AI for real-time voice processing.

## 🚀 Available Endpoints

### Main Endpoints

| Method | Endpoint | Description |
|--------|----------|-----------|
| `GET` | `/` | Basic health check |
| `GET` | `/health` | Application health check |
| `GET` | `/test` | Test endpoint |

### Retell AI Endpoints

#### Call Webhooks
| Method | Endpoint | Description |
|--------|----------|-----------|
| `POST` | `/retell/calling-events` | Webhook to receive call events from Retell AI |

#### Agent Management
| Method | Endpoint | Description |
|--------|----------|-----------|
| `GET` | `/retell/agents` | List all available agents |
| `GET` | `/retell/agents/{agent_id}` | Get information for a specific agent |
| `DELETE` | `/retell/agents/{agent_id}` | Delete an agent |
| `POST` | `/retell/agents/custom` | Create a custom agent |

#### Call Management
| Method | Endpoint | Description |
|--------|----------|-----------|
| `POST` | `/retell/calls/web` | Create a web call using specified agent |
| `POST` | `/retell/calls/phone` | Create a phone call using specified agent |
| `GET` | `/retell/calls/{call_id}` | Get details for a specific call |

#### Health Checks
| Method | Endpoint | Description |
|--------|----------|-----------|
| `GET` | `/retell/health` | Health check specific to Retell module |

## 📝 Usage Examples

### 1. Health Check
```bash
curl -X GET "http://localhost:8000/health"
```

**Response:**
```json
{
  "status": "healthy",
  "service": "Agent Calling"
}
```

### 2. List Agents
```bash
curl -X GET "http://localhost:8000/retell/agents"
```

**Response:**
```json
{
  "status": "success",
  "agents": [
    {
      "agent_id": "agent_123",
      "name": "Dispatch Agent",
      "description": "Professional dispatch agent for driver check-ins",
      "voice_id": "11labs-Adrian"
    }
  ]
}
```

### 3. Create Web Call
```bash
curl -X POST "http://localhost:8000/retell/calls/web" \
  -H "Content-Type: application/json" \
  -d '{
    "agent_id": "agent_123"
  }'
```

**Response:**
```json
{
  "status": "success",
  "message": "Web call created successfully",
  "call_id": "call_abc123",
  "agent_id": "agent_123",
  "call_url": "https://retell.ai/call/abc123"
}
```

### 4. Create Phone Call
```bash
curl -X POST "http://localhost:8000/retell/calls/phone" \
  -H "Content-Type: application/json" \
  -d '{
    "phone_number": "+5511999999999",
    "agent_id": "agent_123"
  }'
```

**Response:**
```json
{
  "status": "success",
  "message": "Phone call created successfully",
  "call_id": "call_def456",
  "agent_id": "agent_123",
  "from_number": "+15551234567",
  "to_number": "+5511999999999"
}
```

### 5. Get Call Details
```bash
curl -X GET "http://localhost:8000/retell/calls/call_abc123"
```

**Response:**
```json
{
  "status": "success",
  "call": {
    "call_id": "call_abc123",
    "agent_id": "agent_123",
    "status": "completed",
    "duration": 120,
    "transcript": "Hello, this is a test call...",
    "analysis": {
      "sentiment": "positive",
      "key_points": ["greeting", "information_gathering"]
    }
  }
}
```

### 6. Create Custom Agent
```bash
curl -X POST "http://localhost:8000/retell/agents/custom" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sales Agent",
    "description": "AI agent for sales calls",
    "conversation_flow_config": {
      "global_prompt": "You are a sales agent...",
      "start_node_id": "greeting",
      "nodes": [
        {
          "id": "greeting",
          "type": "conversation",
          "instruction": {
            "type": "prompt",
            "text": "Hello! I'm calling about our product..."
          }
        }
      ]
    }
  }'
```

**Response:**
```json
{
  "status": "success",
  "message": "Custom agent created successfully",
  "agent": {
    "agent_id": "agent_new123",
    "name": "Sales Agent",
    "description": "AI agent for sales calls",
    "voice_id": "11labs-Adrian"
  }
}
```

### 7. Event Webhook (Retell AI)
```bash
# This endpoint is automatically called by Retell AI
# Example received payload:
{
  "event": "call_ended",
  "call": {
    "call_id": "call_abc123",
    "agent_id": "agent_123",
    "duration": 120
  },
  "event_type": "call_ended",
  "data": {
    "transcript": "Complete conversation transcript...",
    "analysis": "Call analysis data..."
  }
}
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file based on `.env.example`:

```env
# Retell AI Configuration
RETELL_API_KEY=your_retell_api_key_here
RETELL_NUMBER=+15551234567

# Supabase Configuration (Optional)
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_key

# Application Configuration
BASE_URL=http://localhost:8000
```

### Installation
```bash
# Install dependencies
pip install -r requirements.txt

# Run application
python main.py
# or
./run.sh
```

## 📊 Call Event Types

The `/retell/calling-events` webhook processes the following event types:

- `call_started` - Call started
- `call_ended` - Call ended  
- `call_answered` - Call answered
- `call_missed` - Call missed
- `call_analyzed` - Call analyzed

## 🎯 Pre-configured Agents

The application includes two types of pre-configured agents:

1. **Dispatch Agent** - For driver check-ins and load updates
2. **Customer Service Agent** - For general customer service

## 🔒 Security

- Signature verification on Retell AI webhooks
- CORS configuration for origin control
- Validation of required environment variables

## 📞 Support

For issues or questions, check:
1. If environment variables are correctly configured
2. If the Retell AI API key is valid
3. Application logs for error details

---

**Version:** 1.0.0  
**Framework:** FastAPI  
**Integration:** Retell AI