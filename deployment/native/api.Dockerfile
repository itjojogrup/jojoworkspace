FROM rust:1.90-bookworm AS build
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY backend ./backend
RUN cargo build --release -p workspace-api-native
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3 && rm -rf /var/lib/apt/lists/*
COPY --from=build /src/target/release/workspace-api-native /usr/local/bin/workspace-api
USER 65534:65534
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/workspace-api"]
