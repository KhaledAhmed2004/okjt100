# Build Stage
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files and local patches
COPY package*.json ./
COPY patches ./patches

# Install dependencies
RUN npm ci

# Copy source
COPY . .

# Build TypeScript
RUN npm run build

# Production Stage
FROM node:20-slim

WORKDIR /app

# Copy package files and local patches
COPY package*.json ./
COPY patches ./patches

# Install production dependencies only
RUN npm ci --omit=dev && npm install --no-save ora@^5.4.1

# Copy built assets from builder
COPY --from=builder /app/dist ./dist
# Copy public/assets
COPY --from=builder /app/public ./public
# Copy scripts
COPY --from=builder /app/scripts ./scripts

# Set environment to production
ENV NODE_ENV=production

# Expose port (must match your app's port in .env/config)
EXPOSE 5002

# Start the application
CMD ["npm", "start"]
