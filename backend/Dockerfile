# 开发环境Dockerfile
FROM node:20-alpine

# 安装openssl、FFmpeg和其他依赖
RUN apk add --no-cache openssl openssl-dev libc6-compat ffmpeg

# 设置工作目录
WORKDIR /app

# 复制package文件
COPY package*.json ./
COPY prisma ./prisma/

# 安装依赖
RUN npm install

# 生成Prisma客户端
RUN npx prisma generate

# 复制源代码
COPY . .

# 暴露端口
EXPOSE 3000

# 启动命令（开发模式）
CMD ["npm", "run", "start:dev"]

