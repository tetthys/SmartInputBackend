FROM node:24.11.1

WORKDIR /app

COPY . .

CMD ["node", "index.js"]