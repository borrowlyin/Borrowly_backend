# Affiliate Link Click Tracking System

## Overview
Complete click tracking system for agent referral links with fraud prevention and analytics.

## Database Setup

### 1. Run Migration
```sql
psql -U your_user -d borrowly_db_gko9 -f server/migrations/add_affiliate_clicks.sql
```

This creates:
- `affiliate_clicks` table
- `total_clicks` column in `agents` table
- Necessary indexes for performance

## API Endpoints

### 1. Track Click (Public)
```
POST /api/affiliate/track-click
```

**Request Body:**
```json
{
  "referralCode": "ASDQ2422",
  "loanType": "PERSONAL"
}
```

**Response:**
```json
{
  "success": true,
  "clickId": "uuid",
  "isValid": true,
  "message": "Click tracked successfully"
}
```

### 2. Get Agent Clicks
```
GET /api/affiliate/clicks/:agentId?startDate=2026-01-01&endDate=2026-01-31&loanType=PERSONAL&validOnly=true
```

**Response:**
```json
{
  "totalClicks": 150,
  "validClicks": 145,
  "invalidClicks": 5,
  "clicks": [...]
}
```

### 3. Get Click Statistics
```
GET /api/affiliate/stats/:agentId
```

**Response:**
```json
{
  "agentId": "22",
  "guideCode": "ASDQ2422",
  "totalClicks": 145,
  "recentClicks": 45,
  "clicksByLoanType": [
    { "loan_type": "PERSONAL", "count": "80" },
    { "loan_type": "BUSINESS", "count": "65" }
  ]
}
```

### 4. Get Top Links
```
GET /api/affiliate/top-links/:agentId?limit=10
```

**Response:**
```json
{
  "topLinks": [
    { "loan_type": "PERSONAL", "clicks": "80" },
    { "loan_type": "BUSINESS", "clicks": "65" }
  ]
}
```

## Frontend Integration

### Automatic Tracking (Recommended)

Add to any loan page component:

```jsx
import { useAffiliateClickTracking } from '../hooks/useAffiliateClickTracking';

function PersonalLoanPage() {
  // Automatically tracks when page loads with referral code
  useAffiliateClickTracking('PERSONAL');
  
  return <div>Your loan form...</div>;
}
```

### Manual Tracking

```jsx
import { trackAffiliateClick } from '../hooks/useAffiliateClickTracking';

const handleClick = async () => {
  await trackAffiliateClick('ASDQ2422', 'BUSINESS');
};
```

## Fraud Prevention

### Duplicate Click Detection
- Tracks IP address + User Agent
- Blocks duplicate clicks from same IP within 5 minutes
- Invalid clicks are logged but don't increment total_clicks

### Bot Detection
- User agent analysis
- Rate limiting per IP (implement in production)

## Integration Checklist

- [x] Database migration executed
- [x] Backend routes registered in server.js
- [x] AffiliateClick model created
- [x] Agent model updated with total_clicks
- [x] Controller with fraud prevention
- [x] Frontend hook created
- [ ] Add hook to all 7 loan pages
- [ ] Update agent dashboard to show clicks
- [ ] Test click tracking flow

## Usage in Loan Pages

### PersonalLoan_Index.jsx
```jsx
import { useAffiliateClickTracking } from '../../hooks/useAffiliateClickTracking';

function PersonalLoan_Index() {
  useAffiliateClickTracking('PERSONAL');
  // ... rest of component
}
```

### BusinessLoan_index.jsx
```jsx
import { useAffiliateClickTracking } from '../../hooks/useAffiliateClickTracking';

function BusinessLoan_index() {
  useAffiliateClickTracking('BUSINESS');
  // ... rest of component
}
```

Repeat for: HOME, EDUCATION, VEHICLE, GOLD, INSURANCE

## Agent Dashboard Integration

```jsx
import { useState, useEffect } from 'react';
import { ApiBaseUrl } from '../../apiservice';

function AgentDashboard({ agentId }) {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch(`${ApiBaseUrl}/api/affiliate/stats/${agentId}`)
      .then(res => res.json())
      .then(data => setStats(data));
  }, [agentId]);
  
  return (
    <div>
      <h2>Total Clicks: {stats?.totalClicks || 0}</h2>
      <h3>Last 30 Days: {stats?.recentClicks || 0}</h3>
    </div>
  );
}
```

## Testing

### 1. Test Click Tracking
```bash
curl -X POST http://localhost:8080/api/affiliate/track-click \
  -H "Content-Type: application/json" \
  -d '{"referralCode":"ASDQ2422","loanType":"PERSONAL"}'
```

### 2. Verify in Database
```sql
SELECT * FROM affiliate_clicks ORDER BY clicked_at DESC LIMIT 10;
SELECT id, guide_code, total_clicks FROM agents WHERE guide_code = 'ASDQ2422';
```

### 3. Test Duplicate Prevention
Run the same curl command twice within 5 minutes - second should return `isValid: false`

## Performance Considerations

- Indexes on agent_id, referral_code, clicked_at
- Composite index for fraud detection (ip_address, user_agent, clicked_at)
- Limit query results to 1000 records
- Use pagination for large datasets

## Security

- No authentication required for track-click (public endpoint)
- IP address logged for fraud detection
- Rate limiting recommended in production
- User agent validation
- Session-based tracking prevents multiple counts

## Future Enhancements

- [ ] Add rate limiting middleware
- [ ] Implement advanced bot detection
- [ ] Add click-to-conversion analytics
- [ ] Create admin dashboard for click analytics
- [ ] Add geolocation tracking
- [ ] Implement A/B testing for links
- [ ] Add webhook notifications for milestones

## Troubleshooting

### Clicks not being tracked
1. Check if migration ran successfully
2. Verify routes are registered in server.js
3. Check browser console for errors
4. Verify referral code exists in URL

### Invalid clicks showing
- Check if same IP is clicking multiple times
- Verify 5-minute cooldown period
- Check affiliate_clicks table for is_valid=false records

### Total clicks not incrementing
- Only valid clicks increment total_clicks
- Check agent.total_clicks vs COUNT(*) from affiliate_clicks
- Verify agent approval status (must be true)
