# --- Stage 1: Build ---
FROM node:18-alpine as build-stage

# Thiết lập thư mục làm việc
WORKDIR /app

# Copy package.json và package-lock.json
COPY package*.json ./

# Cài đặt dependencies
RUN npm install

# Copy toàn bộ mã nguồn
COPY . .

# Build ứng dụng Vite
RUN npm run build

# --- Stage 2: Serve với Nginx ---
FROM nginx:alpine

# Copy kết quả build từ stage 1 sang thư mục mặc định của Nginx
COPY --from=build-stage /app/dist /usr/share/nginx/html

# Copy file cấu hình Nginx (nếu bạn có cấu hình riêng để hỗ trợ React Router).
# Nếu ứng dụng là SPA, ta cần cấu hình nginx để điều hướng tất cả request về index.html.
# Tạm thời tạo trực tiếp cấu hình cơ bản cho SPA trong container:
RUN echo "server { \
    listen       80; \
    server_name  localhost; \
    location / { \
        root   /usr/share/nginx/html; \
        index  index.html index.htm; \
        try_files \$uri \$uri/ /index.html; \
    } \
}" > /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Chạy nginx ở background
CMD ["nginx", "-g", "daemon off;"]
