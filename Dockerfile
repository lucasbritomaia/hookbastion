FROM python:3.12-slim
LABEL maintainer="Lucas Brito Maia & Lukie Labs <https://lukie.com.br>"
WORKDIR /app
COPY . /app
EXPOSE 8016
ENV PORT=8016
USER nobody
CMD ["python3", "server.py"]
