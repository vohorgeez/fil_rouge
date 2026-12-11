# syntax=docker/dockerfile:1

# Etape 1 : compilation TypeScript, avec les dépendances de développement.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Etape 2 : image d'exécution, sans TypeScript ni dépendances de développement.
FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
# Utilisateur non-root fourni par l'image officielle
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]