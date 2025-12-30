# Use Node.js LTS base image
FROM node:18

# Set working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of your app code
COPY . .

# Expose the port Cloud Run expects
EXPOSE ${PORT}

# Start your Node app
CMD ["node", "server.js"]