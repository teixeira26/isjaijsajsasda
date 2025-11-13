FROM node:18.12.1
WORKDIR /front
COPY .npmrc .npmrc
COPY package.json .
RUN yarn install
RUN rm -f .npmrc
COPY . .
RUN npm rebuild node-sass
EXPOSE 3000
CMD ["yarn", "start"]