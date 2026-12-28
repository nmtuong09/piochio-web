# syntax=docker/dockerfile:1
# Build context là services/app-host.
#   docker build --target test -t piochio-app-host-test services/app-host   (chạy cargo test)
#   docker build -t piochio-app-host services/app-host                      (ảnh chạy thật)

FROM rust:1.100-bookworm AS base
WORKDIR /src
# Tải và dựng sẵn thư viện, để sửa mã nguồn không phải dựng lại từ đầu.
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs && touch src/lib.rs \
    && cargo fetch --locked

FROM base AS test
COPY src ./src
RUN touch src/main.rs src/lib.rs && cargo test --locked

FROM base AS build
RUN cargo build --release --locked
COPY src ./src
RUN touch src/main.rs src/lib.rs && cargo build --release --locked

FROM debian:bookworm-slim AS runtime
RUN useradd --system --uid 10001 --no-create-home app
COPY --from=build /src/target/release/app-host /usr/local/bin/app-host
USER 10001
EXPOSE 4000
ENTRYPOINT ["/usr/local/bin/app-host"]
