FROM rust:1.90-bookworm AS build
WORKDIR /src
COPY Cargo.toml Cargo.lock ./
COPY backend ./backend
RUN cargo build --release -p workspace-api-native
FROM debian:bookworm-slim
COPY --from=build /src/target/release/workspace-api-native /usr/local/bin/workspace-api
USER 65534:65534
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/workspace-api"]
