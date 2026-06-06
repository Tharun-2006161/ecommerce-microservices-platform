FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN apk add --no-cache openssl
RUN npm install

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .
RUN npm run build

# Run Prisma migrations, seed database with admin user, then start the service
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/seed.js && npm run start"]
