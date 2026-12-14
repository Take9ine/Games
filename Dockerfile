FROM nginx:1.27-alpine

COPY index.html style.css main.js /usr/share/nginx/html/

EXPOSE 80
