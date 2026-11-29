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

# Copy node_modules from builder (includes ora and all runtime deps)
COPY --from=builder /app/node_modules ./node_modules

# Ensure local patch is a real directory rather than a symlink across stages
RUN rm -rf node_modules/buffer-equal-constant-time && cp -r patches/buffer-equal-constant-time node_modules/buffer-equal-constant-time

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
