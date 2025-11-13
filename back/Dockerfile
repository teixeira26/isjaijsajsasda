FROM --platform=linux/amd64 node:18.15.0

WORKDIR /back

COPY local-packages ./local-packages
# Build local packages
WORKDIR /back/local-packages/utils
RUN yarn install && yarn build
WORKDIR /back

COPY .npmrc .
COPY package.json .
COPY yarn.lock .
RUN yarn install
RUN rm -f .npmrc

COPY . .

EXPOSE 8080

CMD ["npm", "run", "start-dev"]
