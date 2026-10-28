FROM node:24.22.1-bookworm-slim@sha256:be8204d4bd327363357f532187b752ff62759c31bedf98e9e18fc08c9cbd605c
RUN npm install --global pnpm@12.15.0
WORKDIR /opt/frontend
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
WORKDIR /app
COPY . .
RUN ln -s /opt/frontend/node_modules /app/node_modules
ENV PATH="/opt/frontend/node_modules/.bin:$PATH"
CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "5175", "--strictPort"]
