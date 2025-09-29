-- Create agent configurations table
CREATE TABLE IF NOT EXISTS agent_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  conversation_flow JSONB NOT NULL DEFAULT '{}',
  voice_settings JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create calls table
CREATE TABLE IF NOT EXISTS calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_config_id UUID REFERENCES agent_configs(id) ON DELETE CASCADE,
  driver_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  load_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create call results table
CREATE TABLE IF NOT EXISTS call_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID REFERENCES calls(id) ON DELETE CASCADE,
  transcript TEXT,
  extracted_data JSONB NOT NULL DEFAULT '{}',
  summary TEXT,
  success BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status);
CREATE INDEX IF NOT EXISTS idx_calls_created_at ON calls(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_call_results_call_id ON call_results(call_id);

-- Insert default agent configuration
INSERT INTO agent_configs (name, system_prompt, conversation_flow, voice_settings) VALUES (
  'Default Driver Agent',
  'You are a professional AI assistant calling drivers about their loads. Be polite, clear, and efficient. Your goal is to gather information about load status, delivery updates, and any issues the driver may be experiencing.',
  '{
    "greeting": "Hello, this is an automated call regarding your load. May I speak with the driver?",
    "questions": [
      "What is the current status of your load?",
      "Are you experiencing any delays or issues?",
      "What is your estimated delivery time?",
      "Do you need any assistance with your route?"
    ],
    "closing": "Thank you for the update. Have a safe trip!"
  }',
  '{
    "voice": "professional",
    "speed": "normal",
    "language": "en-US"
  }'
) ON CONFLICT DO NOTHING;
