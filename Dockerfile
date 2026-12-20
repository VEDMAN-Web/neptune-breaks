# One container runs the website and the live auctions. Run exactly ONE instance:
# the auction clocks live in this process.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/src ./src
COPY --from=build /app/server.ts /app/tsconfig.json /app/next.config.mjs ./
EXPOSE 8080
CMD ["npx", "tsx", "server.ts"]
