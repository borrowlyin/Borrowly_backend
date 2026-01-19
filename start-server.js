const { spawn } = require('child_process');
const path = require('path');

let serverProcess = null;
let restartCount = 0;
const maxRestarts = 5;

function startServer() {
  console.log(`🚀 Starting server... (Attempt ${restartCount + 1})`);
  
  serverProcess = spawn('node', ['server.js'], {
    cwd: __dirname,
    stdio: 'inherit'
  });

  serverProcess.on('close', (code) => {
    console.log(`\n⚠️  Server process exited with code ${code}`);
    
    if (code !== 0 && restartCount < maxRestarts) {
      restartCount++;
      console.log(`🔄 Restarting server in 3 seconds... (${restartCount}/${maxRestarts})`);
      setTimeout(startServer, 3000);
    } else if (restartCount >= maxRestarts) {
      console.log(`❌ Max restart attempts (${maxRestarts}) reached. Server stopped.`);
      process.exit(1);
    } else {
      console.log('✅ Server shut down gracefully');
      process.exit(0);
    }
  });

  serverProcess.on('error', (error) => {
    console.error('❌ Failed to start server:', error);
  });
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Received SIGINT, stopping server...');
  if (serverProcess) {
    serverProcess.kill('SIGINT');
  }
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, stopping server...');
  if (serverProcess) {
    serverProcess.kill('SIGTERM');
  }
});

console.log('🎯 Server Monitor Started');
console.log('📋 Use Ctrl+C to stop the server');
console.log('🔄 Server will auto-restart on crashes (max 5 attempts)');
console.log('─'.repeat(50));

startServer();