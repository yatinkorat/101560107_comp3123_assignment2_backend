FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install only production dependencies (cached layer)
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY . .

# Folders for uploaded pictures and log files, owned by the non-root user
RUN mkdir -p uploads logs && chown -R node:node uploads logs
USER node

EXPOSE 5000

# Docker marks the container healthy only when /health returns 200
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||5000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
