# CarryLink MVP - Professional Makefile
# Senior Dev Edition

.PHONY: help up down restart logs clean test build deploy

# Colors for output
GREEN  := \033[0;32m
YELLOW := \033[0;33m
RED    := \033[0;31m
NC     := \033[0m # No Color

##@ General

help: ## Display this help message
	@echo "$(GREEN)CarryLink MVP - Available Commands$(NC)"
	@echo ""
	@awk 'BEGIN {FS = ":.*##"; printf "Usage:\n  make $(YELLOW)<target>$(NC)\n"} /^[a-zA-Z_-]+:.*?##/ { printf "  $(YELLOW)%-15s$(NC) %s\n", $$1, $$2 } /^##@/ { printf "\n$(GREEN)%s$(NC)\n", substr($$0, 5) } ' $(MAKEFILE_LIST)

##@ Development

up: ## Start all services (single command - everything starts!)
	@echo "$(GREEN)🚀 Starting CarryLink MVP...$(NC)"
	@docker-compose up -d
	@echo ""
	@echo "$(GREEN)✅ All services starting!$(NC)"
	@echo ""
	@echo "$(YELLOW)📊 Service Status:$(NC)"
	@sleep 5
	@docker-compose ps
	@echo ""
	@echo "$(GREEN)🌐 Access Points:$(NC)"
	@echo "  Frontend:    http://localhost:3000"
	@echo "  Backend API: http://localhost:3001/api"
	@echo "  Swagger:     http://localhost:3001/api/docs"
	@echo "  Nginx:       http://localhost:80"
	@echo ""
	@echo "$(YELLOW)📝 View Logs:$(NC) make logs"
	@echo "$(YELLOW)🛑 Stop All:$(NC)  make down"

dev: up ## Alias for 'up' - start all services

start: up ## Alias for 'up' - start all services

down: ## Stop all services
	@echo "$(YELLOW)🛑 Stopping all services...$(NC)"
	@docker-compose down
	@echo "$(GREEN)✅ All services stopped$(NC)"

stop: down ## Alias for 'down' - stop all services

restart: ## Restart all services
	@echo "$(YELLOW)🔄 Restarting all services...$(NC)"
	@docker-compose restart
	@echo "$(GREEN)✅ All services restarted$(NC)"

##@ Logs & Monitoring

logs: ## View logs from all services
	@docker-compose logs -f

logs-backend: ## View backend logs only
	@docker-compose logs -f backend

logs-frontend: ## View frontend logs only
	@docker-compose logs -f frontend

logs-db: ## View database logs only
	@docker-compose logs -f postgres

ps: ## Show running services
	@docker-compose ps

status: ps ## Alias for 'ps' - show service status

##@ Database

db-studio: ## Open Prisma Studio (database GUI)
	@echo "$(GREEN)🗄️  Opening Prisma Studio...$(NC)"
	@docker-compose exec backend npx prisma studio

db-reset: ## Reset database (WARNING: deletes all data!)
	@echo "$(RED)⚠️  WARNING: This will delete ALL data!$(NC)"
	@read -p "Are you sure? (yes/no): " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		echo "$(YELLOW)🗄️  Resetting database...$(NC)"; \
		docker-compose exec backend npx prisma migrate reset --force; \
		echo "$(GREEN)✅ Database reset complete$(NC)"; \
	else \
		echo "$(GREEN)Cancelled$(NC)"; \
	fi

db-migrate: ## Run database migrations
	@echo "$(YELLOW)🗄️  Running migrations...$(NC)"
	@docker-compose exec backend npx prisma migrate deploy
	@echo "$(GREEN)✅ Migrations complete$(NC)"

db-seed: ## Seed database with sample data
	@echo "$(YELLOW)🌱 Seeding database...$(NC)"
	@docker-compose exec backend npm run prisma:seed
	@echo "$(GREEN)✅ Database seeded$(NC)"

##@ Testing

test: ## Run all backend tests
	@echo "$(YELLOW)🧪 Running tests...$(NC)"
	@docker-compose exec backend npm test

test-watch: ## Run tests in watch mode
	@docker-compose exec backend npm run test:watch

test-integration: ## Run integration tests
	@echo "$(YELLOW)🧪 Running integration tests...$(NC)"
	@docker-compose -f docker-compose.test.yml up -d
	@docker-compose exec backend npm run test:integration
	@docker-compose -f docker-compose.test.yml down

test-cov: ## Run tests with coverage
	@docker-compose exec backend npm run test:cov

##@ Cleanup

clean: ## Remove all containers, volumes, and build artifacts
	@echo "$(RED)🧹 Cleaning up...$(NC)"
	@docker-compose down -v
	@docker system prune -f
	@echo "$(GREEN)✅ Cleanup complete$(NC)"

clean-all: ## Nuclear option - remove everything including images
	@echo "$(RED)💣 Nuclear cleanup - removing EVERYTHING...$(NC)"
	@read -p "This will remove all Docker images, containers, and volumes. Continue? (yes/no): " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		docker-compose down -v --rmi all; \
		docker system prune -af --volumes; \
		echo "$(GREEN)✅ Everything cleaned$(NC)"; \
	else \
		echo "$(GREEN)Cancelled$(NC)"; \
	fi

##@ Build

build: ## Rebuild all Docker images
	@echo "$(YELLOW)🔨 Building Docker images...$(NC)"
	@docker-compose build
	@echo "$(GREEN)✅ Build complete$(NC)"

rebuild: ## Rebuild and restart all services
	@echo "$(YELLOW)🔨 Rebuilding and restarting...$(NC)"
	@docker-compose up -d --build
	@echo "$(GREEN)✅ Rebuild complete$(NC)"

##@ Utilities

shell-backend: ## Open shell in backend container
	@docker-compose exec backend sh

shell-frontend: ## Open shell in frontend container
	@docker-compose exec frontend sh

shell-db: ## Open PostgreSQL shell
	@docker-compose exec postgres psql -U carrylink -d carrylink

install: ## Install dependencies in all containers
	@echo "$(YELLOW)📦 Installing dependencies...$(NC)"
	@docker-compose exec backend npm install
	@docker-compose exec frontend npm install
	@echo "$(GREEN)✅ Dependencies installed$(NC)"

##@ Quick Actions

quick-start: build up ## Build and start everything (first time setup)
	@echo "$(GREEN)🎉 First time setup complete!$(NC)"
	@echo ""
	@echo "$(YELLOW)Next steps:$(NC)"
	@echo "  1. Visit http://localhost:3000"
	@echo "  2. Create an account"
	@echo "  3. Explore the API at http://localhost:3001/api/docs"

demo: up db-seed ## Start services and seed demo data
	@echo "$(GREEN)🎬 Demo environment ready!$(NC)"

health: ## Check health of all services
	@echo "$(YELLOW)🏥 Checking service health...$(NC)"
	@echo ""
	@echo "$(GREEN)Backend:$(NC)"
	@curl -f http://localhost:3001/api/auth/login 2>/dev/null && echo "  ✅ Healthy" || echo "  ❌ Unhealthy"
	@echo ""
	@echo "$(GREEN)Frontend:$(NC)"
	@curl -f http://localhost:3000 2>/dev/null && echo "  ✅ Healthy" || echo "  ❌ Unhealthy"
	@echo ""
	@echo "$(GREEN)PostgreSQL:$(NC)"
	@docker-compose exec postgres pg_isready -U carrylink && echo "  ✅ Healthy" || echo "  ❌ Unhealthy"
	@echo ""

##@ Production

prod-build: ## Build production images
	@echo "$(YELLOW)🏭 Building production images...$(NC)"
	@docker-compose -f docker-compose.prod.yml build
	@echo "$(GREEN)✅ Production build complete$(NC)"

prod-up: ## Start production environment
	@docker-compose -f docker-compose.prod.yml up -d
	@echo "$(GREEN)🚀 Production environment started$(NC)"

prod-down: ## Stop production environment
	@docker-compose -f docker-compose.prod.yml down

##@ Information

info: ## Show system information
	@echo "$(GREEN)📊 CarryLink MVP - System Information$(NC)"
	@echo ""
	@echo "$(YELLOW)Docker Version:$(NC)"
	@docker --version
	@echo ""
	@echo "$(YELLOW)Docker Compose Version:$(NC)"
	@docker-compose --version
	@echo ""
	@echo "$(YELLOW)Running Containers:$(NC)"
	@docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
	@echo ""
	@echo "$(YELLOW)Disk Usage:$(NC)"
	@docker system df
