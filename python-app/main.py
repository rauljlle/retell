import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from supabase import Client, create_client

# Import Retell routes
from retell_routes import router as retell_router

# Load environment variables
load_dotenv()

app = FastAPI(
    title="Agent Calling API",
    description="API designed to handle call events and interact with Supabase.",
    version="1.0.0"
)

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify allowed domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Function to get Supabase client (optional)
def get_supabase_client():
    SUPABASE_URL = os.getenv("SUPABASE_URL")
    SUPABASE_KEY = os.getenv("SUPABASE_KEY")
    
    if not SUPABASE_URL or not SUPABASE_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SUPABASE_URL and SUPABASE_KEY must be set in environment variables"
        )
    
    return create_client(SUPABASE_URL, SUPABASE_KEY)

@app.get("/")
async def root():
    return {"message": "all ok!"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Agent Calling"}

# Test endpoint that works without Supabase
@app.get("/test")
async def test_endpoint():
    return {
        "message": "Test endpoint working!",
        "supabase_configured": bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_KEY"))
    }

# Include Retell routes
app.include_router(retell_router)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)