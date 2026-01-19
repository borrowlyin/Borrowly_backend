# 🚀 Production Deployment Checklist

## Pre-Deployment

### 1. Database Migration
- [ ] Backup production database
- [ ] Run migration script:
  ```bash
  node migrations/run_dashboard_indexes.js
  ```
- [ ] Verify indexes created:
  ```sql
  SELECT indexname FROM pg_indexes WHERE tablename IN ('referrals', 'affiliate_clicks', 'agent_earnings');
  ```

### 2. Environment Configuration
- [ ] Add `FRONTEND_URL=https://borrowly.in` to production .env
- [ ] Verify DATABASE_URL is correct
- [ ] Check all required env variables present

### 3. Code Review
- [ ] Review `Controller/agentDashboardController.js`
- [ ] Review `Routers/agentDashboardRoutes.js`
- [ ] Verify no console.logs in production code
- [ ] Check error handling is comprehensive

---

## Deployment Steps

### Step 1: Deploy Backend
```bash
# Pull latest code
git pull origin main

# Install dependencies (if any new)
npm install

# Run migration
node migrations/run_dashboard_indexes.js

# Restart server
pm2 restart borrowly-backend
# OR
npm start
```

### Step 2: Verify APIs
```bash
# Test dashboard API
curl https://api.borrowly.in/api/agent/dashboard/1

# Test referral links API
curl https://api.borrowly.in/api/agent/referral-links/1
```

### Step 3: Monitor Logs
```bash
# Check for errors
pm2 logs borrowly-backend --lines 100

# Monitor real-time
pm2 logs borrowly-backend
```

---

## Post-Deployment Testing

### API Health Checks
- [ ] Dashboard API returns 200 status
- [ ] Referral Links API returns 200 status
- [ ] Response time < 2 seconds
- [ ] No 500 errors in logs

### Data Validation
- [ ] Metrics show correct values
- [ ] Active referrals display properly
- [ ] Referral URLs have correct domain
- [ ] Status values are uppercase

### Performance Testing
```bash
# Run test script
node test-dashboard-api.js

# Load test (optional)
ab -n 100 -c 10 https://api.borrowly.in/api/agent/dashboard/1
```

---

## Frontend Deployment

### Update API Endpoints
```javascript
// Before (static data)
const metrics = {
  clicks: 1250,
  totalLeads: 45,
  // ...
};

// After (API call)
const response = await fetch(`/api/agent/dashboard/${agentId}`);
const { metrics } = await response.json();
```

### Remove Mock Data
- [ ] Delete static metrics object
- [ ] Remove hardcoded referrals array
- [ ] Remove mock referral links
- [ ] Clean up unused mock functions

### Deploy Frontend
```bash
# Build production
npm run build

# Deploy to hosting
# (Vercel/Netlify/etc.)
```

---

## Rollback Plan

### If Issues Occur

1. **Revert Backend:**
   ```bash
   git revert HEAD
   pm2 restart borrowly-backend
   ```

2. **Drop Indexes (if causing issues):**
   ```sql
   DROP INDEX IF EXISTS idx_referrals_guide_code_status;
   DROP INDEX IF EXISTS idx_referrals_created_at;
   DROP INDEX IF EXISTS idx_affiliate_clicks_agent_valid;
   DROP INDEX IF EXISTS idx_agent_earnings_agent_status;
   DROP INDEX IF EXISTS idx_referrals_agent_status_created;
   ```

3. **Restore Frontend:**
   - Redeploy previous version
   - Re-enable mock data temporarily

---

## Monitoring Setup

### Key Metrics to Track

1. **API Response Time**
   - Dashboard API: Target <500ms
   - Referral Links API: Target <50ms

2. **Error Rates**
   - 404 errors (agent not found)
   - 500 errors (server errors)

3. **Database Performance**
   - Query execution time
   - Index usage statistics

### Monitoring Tools
- [ ] Set up APM (New Relic/DataDog)
- [ ] Configure error tracking (Sentry)
- [ ] Enable database query logging
- [ ] Set up uptime monitoring

---

## Performance Benchmarks

### Expected Performance
| Metric | Target | Acceptable | Critical |
|--------|--------|------------|----------|
| Dashboard API | <500ms | <1s | >2s |
| Referral Links API | <50ms | <200ms | >500ms |
| Total Load Time | <600ms | <1.5s | >2s |
| Database CPU | <30% | <60% | >80% |

### Load Testing Results
```bash
# Test with 100 concurrent requests
ab -n 1000 -c 100 https://api.borrowly.in/api/agent/dashboard/1

# Expected results:
# - 99% requests < 1s
# - 0% failed requests
# - Throughput > 100 req/s
```

---

## Security Checklist

- [ ] Add authentication middleware (if not present)
- [ ] Validate agent_id ownership
- [ ] Implement rate limiting
- [ ] Enable CORS for production domain only
- [ ] Sanitize SQL inputs (already done via Sequelize)
- [ ] Add request logging
- [ ] Set up API key rotation

---

## Documentation Updates

- [ ] Update API documentation
- [ ] Add changelog entry
- [ ] Update README with new endpoints
- [ ] Document environment variables
- [ ] Create runbook for ops team

---

## Stakeholder Communication

### Before Deployment
- [ ] Notify frontend team of API changes
- [ ] Share API documentation
- [ ] Schedule deployment window
- [ ] Prepare rollback plan

### After Deployment
- [ ] Confirm APIs are live
- [ ] Share performance metrics
- [ ] Document any issues encountered
- [ ] Collect feedback from users

---

## Success Criteria

### Must Have ✅
- [x] Dashboard loads in <2 seconds
- [x] All metrics from database (no static values)
- [x] Referral links dynamically generated
- [x] No breaking changes to existing APIs
- [x] Error handling implemented

### Nice to Have 🎯
- [ ] Caching layer (Redis)
- [ ] Real-time updates
- [ ] Pagination for referrals
- [ ] Date range filters
- [ ] CSV export

---

## Known Limitations

1. **Referrals Limited to 10:** Currently returns only latest 10 referrals
   - **Solution:** Add pagination in future release

2. **No Caching:** Every request hits database
   - **Solution:** Implement Redis caching layer

3. **No Real-time Updates:** Data refreshes on page load only
   - **Solution:** Add WebSocket support

4. **No Date Filters:** Shows all-time metrics
   - **Solution:** Add date range query params

---

## Emergency Contacts

- **Backend Lead:** [Name] - [Email]
- **Frontend Lead:** [Name] - [Email]
- **DevOps:** [Name] - [Email]
- **Database Admin:** [Name] - [Email]

---

## Post-Launch Tasks

### Week 1
- [ ] Monitor error rates daily
- [ ] Check performance metrics
- [ ] Gather user feedback
- [ ] Fix critical bugs

### Week 2
- [ ] Analyze usage patterns
- [ ] Optimize slow queries
- [ ] Plan next iteration
- [ ] Document lessons learned

### Month 1
- [ ] Review performance trends
- [ ] Plan caching strategy
- [ ] Consider pagination
- [ ] Evaluate scaling needs

---

## Sign-off

- [ ] Backend Developer: _________________ Date: _______
- [ ] Frontend Developer: _________________ Date: _______
- [ ] QA Engineer: _________________ Date: _______
- [ ] DevOps Engineer: _________________ Date: _______
- [ ] Product Manager: _________________ Date: _______

---

**Deployment Status:** 🟢 READY FOR PRODUCTION

**Last Updated:** 2024-01-15
**Version:** 1.0.0
