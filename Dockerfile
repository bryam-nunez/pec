FROM node:24.15.0-bookworm-slim AS node
FROM ubuntu:latest AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libstdc++6 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=node /usr/local/ /usr/local/
WORKDIR /pec

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g "pnpm@$(node -p 'require("./package.json").devEngines.packageManager.version')" \
    && pnpm install --frozen-lockfile

FROM dependencies AS setup
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends curl jq python3 tzdata \
    && rm -rf /var/lib/apt/lists/*
COPY scripts/basemap.lock.json scripts/
RUN set -eu; version=$(jq -r .pmtilesVersion scripts/basemap.lock.json); \
    case "$(uname -m)" in \
      x86_64) arch=x86_64; hash=3ed7dbf4ec2e6dfe5e25b6f70d1ffc932729f93c86db353bf514dd71010a312f ;; \
      aarch64) arch=arm64; hash=f8bd47e7ea866863489cad588fbaf2f31f42e5821f7a03f009b3769f05801cb1 ;; \
      *) echo "Unsupported PMTiles architecture"; exit 1 ;; \
    esac; \
    curl -fsSL --retry 3 "https://github.com/protomaps/go-pmtiles/releases/download/v$version/go-pmtiles_${version}_Linux_${arch}.tar.gz" -o /tmp/cli.tar.gz; \
    echo "$hash  /tmp/cli.tar.gz" | sha256sum -c -; \
    tar -xzf /tmp/cli.tar.gz -C /usr/local/bin pmtiles; rm /tmp/cli.tar.gz
COPY scripts/ scripts/
CMD ["sh", "scripts/setup-data.sh"]

FROM dependencies AS build
COPY . .
# Register the public URLs in Vinext. Compose mounts the real files at startup.
RUN mkdir -p public/maps && touch public/maps/spain.pmtiles public/maps/railways.geojson \
    && pnpm run build

FROM base
ENV NODE_ENV=production PEC_SERVE=1
COPY --from=build /pec/package.json ./
COPY --from=build /pec/node_modules ./node_modules
COPY --from=build /pec/.vinext/build ./.vinext/build
COPY LICENSE ./
USER 1000:1000
EXPOSE 3000
CMD ["./node_modules/.bin/vinext", "start", "--outDir", ".vinext/build", "--hostname", "0.0.0.0", "--port", "3000"]
