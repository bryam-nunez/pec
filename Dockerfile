FROM node:24.15.0-bookworm-slim AS node
FROM ubuntu:latest AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libstdc++6 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/ /usr/local/
WORKDIR /pec

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g "pnpm@$(node -p 'require("./package.json").devEngines.packageManager.version')" \
    && pnpm install --frozen-lockfile
COPY . .
RUN pnpm run build

FROM base
ENV NODE_ENV=production PEC_SERVE=1
COPY --from=build /pec/package.json ./
COPY --from=build /pec/node_modules ./node_modules
COPY --from=build /pec/.vinext/build ./.vinext/build
COPY LICENSE ./
USER 1000:1000
EXPOSE 3000
CMD ["./node_modules/.bin/vinext", "start", "--outDir", ".vinext/build", "--hostname", "0.0.0.0", "--port", "3000"]
