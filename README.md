# Panel Console

Panel Console is a self-hosted, web-based control panel for managing Docker containers. It simplifies the process of deploying and managing your applications by providing a user-friendly interface for configuring and deploying services. It uses Traefik as a reverse proxy to automatically handle HTTPS and routing for your services.

## Features

- **User-Friendly Interface:** A simple and intuitive web interface for managing your applications.
- **Docker Compose Generator:** Automatically generates `docker-compose.yml` files based on your service configurations.
- **Automatic HTTPS:** Uses Traefik and Let's Encrypt to automatically provide SSL certificates for your services.
- **Service Discovery:** Traefik automatically discovers and routes traffic to your services.
- **Application and Service Management:** Organize your containers into "apps" and "services" for better management.

## Getting Started

These instructions will guide you through setting up Panel Console on your server.

### Prerequisites

- A server with Docker and Docker Compose installed.
- A domain name pointed to your server's IP address.

### Installation

1.  **Create a `docker-compose.yml` file:**

    Create a file named `docker-compose.yml` and paste the following content into it:

    ```yaml
    services:
      traefik:
        image: traefik:v3.5
        container_name: traefik
        restart: unless-stopped
        ports:
          - "80:80"
          - "443:443"
        volumes:
          - /var/run/docker.sock:/var/run/docker.sock:ro
          - ./traefik-data:/data
        command:
          - --providers.docker=true
          - --providers.docker.exposedbydefault=false
          - --providers.docker.network=traefik-network
          - --entrypoints.web.address=:80
          - --entrypoints.websecure.address=:443
          - --certificatesresolvers.letsencrypt.acme.storage=/data/acme.json
          - --certificatesresolvers.letsencrypt.acme.httpchallenge.entrypoint=web
          - --log.level=INFO
          - --accesslog=true
        networks:
          - traefik-network
      panel:
        build: ghcr.io/adzepcom/panel:latest
        container_name: panel
        restart: unless-stopped
        depends_on:
          traefik:
            condition: service_started
        healthcheck:
          test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
          interval: 30s
          timeout: 3s
          start_period: 10s
          retries: 3
        volumes:
          # Mount Docker socket so panel can manage containers
          - /var/run/docker.sock:/var/run/docker.sock
          # Persistent storage (database + apps - matches nuxt.config.ts runtimeConfig paths)
          - ./data:/var/lib/panel
        networks:
          - traefik-network
        labels:
          # Traefik routing
          - "traefik.enable=true"
          - "traefik.http.routers.panel.rule=Host(`${PANEL_DOMAIN?Variable PANEL_DOMAIN is not set}`)"
          - "traefik.http.routers.panel.entrypoints=websecure"
          - "traefik.http.routers.panel.tls=true"
          - "traefik.http.routers.panel.tls.certresolver=letsencrypt"
          - "traefik.http.services.panel.loadbalancer.server.port=3000"

          # HTTP to HTTPS redirect
          - "traefik.http.routers.panel-http.rule=Host(`${PANEL_DOMAIN?Variable PANEL_DOMAIN is not set}`)"
          - "traefik.http.routers.panel-http.entrypoints=web"
          - "traefik.http.routers.panel-http.middlewares=panel-https-redirect"
          - "traefik.http.middlewares.panel-https-redirect.redirectscheme.scheme=https"
          - "traefik.http.middlewares.panel-https-redirect.redirectscheme.permanent=true"

    networks:
      traefik-network:
        name: traefik-network
        driver: bridge
    ```

2.  **Create a `.env` file:**

    Create a `.env` file in the same directory as the `docker-compose.yml` file and add the following line, replacing `your-domain.com` with your actual domain:

    ```
    PANEL_DOMAIN=your-domain.com
    ```

3.  **Start the application:**

    Run the following command to start the Panel Console and Traefik:

    ```bash
    docker-compose up -d
    ```

4.  **Access the Panel Console:**

    Open your web browser and navigate to `https://your-domain.com`. You should see the Panel Console interface.

## How It Works

Panel Console is a Nuxt.js application that runs in a Docker container. It uses a SQLite database to store its configuration. The main components are:

- **Panel Service:** The main web application that you interact with.
- **Traefik Service:** A reverse proxy that handles incoming traffic and routes it to the appropriate services. It also automatically obtains SSL certificates from Let's Encrypt.

When you create an "app" and add "services" to it through the Panel Console interface, the application generates a `docker-compose.yml` file for that app and uses the Docker socket to deploy it.

### Apps and Services

- **Apps:** An "app" is a collection of related services. For example, you might have a "blog" app that consists of a "wordpress" service and a "mysql" service.
- **Services:** A "service" is a single Docker container. You can configure its image, ports, volumes, environment variables, and more.

### Routing and HTTPS

When you define a route for a service, Panel Console automatically adds the necessary labels to the service's configuration so that Traefik can discover it and route traffic to it. If you have a domain name configured, Traefik will also automatically obtain an SSL certificate for that domain, enabling HTTPS.

## Development

If you want to contribute to the development of Panel Console, you'll need to clone the repository:

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/your-username/panel-console.git
    cd panel-console
    ```

2.  **Install dependencies:**

    ```bash
    pnpm install
    ```

3.  **Start the development server:**

    ```bash
    pnpm dev
    ```

This will start the Nuxt.js development server. You can then access the application at `http://localhost:3000`.
