-- Add indexes for optimized dashboard queries
-- Run this migration to improve query performance

-- Index on referrals for agent lookups
CREATE INDEX IF NOT EXISTS idx_referrals_guide_code_status ON referrals(guide_code, loan_status);
CREATE INDEX IF NOT EXISTS idx_referrals_created_at ON referrals(created_at DESC);

-- Index on affiliate_clicks for agent metrics
CREATE INDEX IF NOT EXISTS idx_affiliate_clicks_agent_valid ON affiliate_clicks(agent_id, is_valid);

-- Index on agent_earnings for payout calculations
CREATE INDEX IF NOT EXISTS idx_agent_earnings_agent_status ON agent_earnings(agent_id, payout_status);

-- Composite index for faster aggregations
CREATE INDEX IF NOT EXISTS idx_referrals_agent_status_created ON referrals(guide_code, loan_status, created_at DESC);
