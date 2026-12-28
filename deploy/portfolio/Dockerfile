FROM nginxinc/nginx-unprivileged:stable-alpine
COPY default.conf /etc/nginx/conf.d/default.conf
COPY site/ /srv/medrag/
EXPOSE 8080
