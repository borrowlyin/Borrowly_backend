# 🚀 Borrowly Server Startup Guide

## Quick Start Commands

### Option 1: Auto-Restart Server (Recommended)
```bash
cd "V:\D\Internship\PregasusNexus\Borrowly\server"
npm run monitor
```
- ✅ Automatically restarts if server crashes
- ✅ Shows detailed startup information
- ✅ Handles up to 5 restart attempts
- ✅ Use Ctrl+C to stop gracefully

### Option 2: Development Mode
```bash
cd "V:\D\Internship\PregasusNexus\Borrowly\server"
npm run dev
```
- ✅ Auto-restarts on file changes
- ✅ Good for development

### Option 3: Standard Start
```bash
cd "V:\D\Internship\PregasusNexus\Borrowly\server"
npm start
```
- ✅ Basic server start
- ❌ No auto-restart on crashes

## Server Status Check

Visit: http://localhost:8080/healthz
- Shows server health, uptime, memory usage
- Confirms server is running properly

## Training System Status

Visit: http://localhost:8080/api/training/test-status/[agent-email]
- Check agent training progress
- Verify dashboard unlock status

## Troubleshooting

### If Server Keeps Crashing:
1. Check database connection in .env file
2. Ensure PostgreSQL is running
3. Run: `npm run migrate-training` to fix data issues

### If Port 8080 is Busy:
1. Kill existing process: `taskkill /f /im node.exe`
2. Or change PORT in .env file

### Database Issues:
1. Verify DATABASE_URL in .env
2. Test connection: `npm run migrate-training`

## Current System Status ✅

- ✅ Agent Training System: Fully Operational
- ✅ Course Referral Dashboard: Active
- ✅ Video Progression: Working (3 videos)
- ✅ Dashboard Unlocking: Automatic after training
- ✅ Tab Navigation: Complete
- ✅ Database: Properly configured
- ✅ Error Handling: Enhanced
- ✅ Auto-Restart: Implemented

## Agent Training Flow ✅

1. Agent logs in → Course Referral Dashboard
2. Clicks Training tab → 3 sequential videos
3. Completes videos → Next video unlocks
4. Finishes all 3 → Full Dashboard unlocks
5. Tab system → Access all features

**Your system is ready for production! 🎉**