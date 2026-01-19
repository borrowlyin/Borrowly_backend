class MemoryCache {
  constructor() {
    this.cache = new Map();
    this.timers = new Map();
    
    // Clean up expired entries every 5 minutes
    setInterval(() => this.cleanup(), 300000);
  }

  set(key, data, ttlSeconds = 60) {
    try {
      // Clear existing timer if any
      if (this.timers.has(key)) {
        clearTimeout(this.timers.get(key));
      }

      // Store data
      this.cache.set(key, {
        data,
        expiry: Date.now() + (ttlSeconds * 1000)
      });

      // Set expiry timer
      const timer = setTimeout(() => {
        this.cache.delete(key);
        this.timers.delete(key);
      }, ttlSeconds * 1000);
      
      this.timers.set(key, timer);
    } catch (error) {
      console.error('Cache set error:', error);
    }
  }

  get(key) {
    try {
      const cached = this.cache.get(key);
      
      if (!cached) {
        return null;
      }
      
      // Check if expired
      if (cached.expiry <= Date.now()) {
        this.delete(key);
        return null;
      }
      
      return cached.data;
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  delete(key) {
    try {
      this.cache.delete(key);
      
      if (this.timers.has(key)) {
        clearTimeout(this.timers.get(key));
        this.timers.delete(key);
      }
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  // Invalidate all cache entries for an agent
  invalidateAgent(agentId) {
    const keysToDelete = [];
    
    for (const key of this.cache.keys()) {
      if (key.includes(`:${agentId}`)) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.delete(key));
  }

  // Clean up expired entries
  cleanup() {
    const now = Date.now();
    const keysToDelete = [];
    
    for (const [key, value] of this.cache.entries()) {
      if (value.expiry <= now) {
        keysToDelete.push(key);
      }
    }
    
    keysToDelete.forEach(key => this.delete(key));
  }

  // Get cache stats
  getStats() {
    return {
      size: this.cache.size,
      timers: this.timers.size
    };
  }
}

module.exports = new MemoryCache();