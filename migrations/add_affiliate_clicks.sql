-- Add total_clicks column to agent_registration table
ALTER TABLE agent_registration 
ADD COLUMN IF NOT EXISTS total_clicks INTEGER DEFAULT 0;

-- Create affiliate_clicks table
CREATE TABLE IF NOT EXISTS affiliate_clicks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id BIGINT NOT NULL REFERENCES agent_registration(id) ON DELETE CASCADE,
    referral_code VARCHAR(50) NOT NULL,
    loan_type VARCHAR(20),
    ip_address VARCHAR(45),
    user_agent TEXT,
    referrer TEXT,
    is_valid BOOLEAN DEFAULT true,
    clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_agent_id ON affiliate_clicks(agent_id);
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_referral_code ON affiliate_clicks(referral_code);
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_clicked_at ON affiliate_clicks(clicked_at);
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_fraud_check ON affiliate_clicks(ip_address, user_agent, clicked_at);

-- Add constraint to loan_type enum
ALTER TABLE affiliate_clicks 
ADD CONSTRAINT check_loan_type 
CHECK (loan_type IN ('PERSONAL', 'HOME', 'BUSINESS', 'EDUCATION', 'VEHICLE', 'GOLD', 'INSURANCE'));
