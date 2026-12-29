# syntax=docker/dockerfile:1
# Một ảnh cho cả web và worker, dùng cùng compose.may-chu.yaml.
FROM node:24-bookworm-slim
ENV NEXT_TELEMETRY_DISABLED=1
# LibreOffice đổi Word, PowerPoint sang PDF để xem ngay trên trang. Font thay cho Times, Calibri, Cambria.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libreoffice-writer-nogui libreoffice-impress-nogui \
    fonts-liberation2 fonts-crosextra-carlito fonts-crosextra-caladea \
  && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@12.6.0 && mkdir /app && chown node:node /app
USER node
WORKDIR /app
# Tải thư viện theo lockfile trước, để sửa mã nguồn không phải tải lại.
COPY --chown=node:node pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY --chown=node:node . .
RUN pnpm install --frozen-lockfile --offline
# Hai biến được ghi vào trang lúc build. Khóa bí mật chỉ đưa vào lúc chạy.
ARG CONTACT_EMAIL
ARG ANALYTICS_ID
RUN pnpm build
ENV NODE_ENV=production
EXPOSE 3000
WORKDIR /app/apps/web
CMD ["node_modules/.bin/next", "start"]
