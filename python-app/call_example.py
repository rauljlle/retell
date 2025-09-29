"""
Example of how to use Retell call routes
"""

import json

import requests

# API base URL
BASE_URL = "http://localhost:8000"

def create_web_call_example():
    """
    Example of how to create a web call
    """
    # Replace with your actual agent ID
    agent_id = "oBeDLoLOeuAbiuaMFXRtDOLriTJ5tSxD"
    
    # Make request to create web call
    response = requests.post(
        f"{BASE_URL}/retell/calls/web",
        json={"agent_id": agent_id}
    )
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Web call created successfully!")
        print(f"Call ID: {result['call_id']}")
        print(f"Agent ID: {result['agent_id']}")
        print(f"Call URL: {result['call_url']}")
        return result
    else:
        print(f"❌ Error creating web call: {response.status_code}")
        print(response.json())
        return None

def create_phone_call_example():
    """
    Example of how to create a phone call
    """
    # Replace with actual values
    agent_id = "oBeDLoLOeuAbiuaMFXRtDOLriTJ5tSxD"
    phone_number = "+5511999999999"  # Destination number
    
    # Make request to create phone call
    response = requests.post(
        f"{BASE_URL}/retell/calls/phone",
        json={
            "agent_id": agent_id,
            "phone_number": phone_number
        }
    )
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Phone call created successfully!")
        print(f"Call ID: {result['call_id']}")
        print(f"Agent ID: {result['agent_id']}")
        print(f"From: {result['from_number']}")
        print(f"To: {result['to_number']}")
        return result
    else:
        print(f"❌ Error creating phone call: {response.status_code}")
        print(response.json())
        return None

def get_call_details_example(call_id: str):
    """
    Example of how to get call details
    """
    response = requests.get(f"{BASE_URL}/retell/calls/{call_id}")
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Call details retrieved successfully!")
        print(json.dumps(result, indent=2))
        return result
    else:
        print(f"❌ Error fetching call details: {response.status_code}")
        print(response.json())
        return None

def list_agents_example():
    """
    Example of how to list available agents
    """
    response = requests.get(f"{BASE_URL}/retell/agents")
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Agents listed successfully!")
        print(f"Total agents: {len(result['agents'])}")
        for agent in result['agents']:
            print(f"- {agent['name']} (ID: {agent['agent_id']})")
        return result
    else:
        print(f"❌ Error listing agents: {response.status_code}")
        print(response.json())
        return None

if __name__ == "__main__":
    print("🚀 Examples of using Retell call routes")
    print("=" * 50)
    
    # List agents first
    print("\n1. Listing available agents...")
    agents_result = list_agents_example()
    
    if agents_result and agents_result['agents']:
        # Use the first available agent for the example
        agent_id = agents_result['agents'][0]['agent_id']
        
        print(f"\n2. Creating web call with agent {agent_id}...")
        web_call_result = create_web_call_example()
        
        if web_call_result:
            print(f"\n3. Getting call details for {web_call_result['call_id']}...")
            get_call_details_example(web_call_result['call_id'])
    else:
        print("\n⚠️  No agents found. Create an agent first.")
        print("   Execute: python retell_agents.py")        print("   Execute: python retell_agents.py")