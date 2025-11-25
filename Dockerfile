FROM node:24.11.1

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN chmod +x ./run/test.sh

CMD ["./run/test.sh"]
