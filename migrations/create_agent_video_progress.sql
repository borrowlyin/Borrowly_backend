-- Create agent_video_progress table
CREATE TABLE IF NOT EXISTS agent_video_progress (
  id BIGSERIAL PRIMARY KEY,
  agent_id BIGINT NOT NULL REFERENCES agent_registration(id),
  video_id BIGINT NOT NULL REFERENCES training_videos(id),
  completed BOOLEAN DEFAULT FALSE NOT NULL,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(agent_id, video_id)
);