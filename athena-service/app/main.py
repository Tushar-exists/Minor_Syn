from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from .routers import analytics, health
from .consumers.message_consumer import start_consumers
from .schedulers.weekly_job import start_scheduler

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Athena Service",
    description="Organizational Analytics Engine for SYNAPSE by TUSHAR",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["analytics"])


@app.on_event("startup")
async def startup_event():
    logger.info("Starting Athena Service...")
    # Start RabbitMQ consumers
    try:
        start_consumers()
        logger.info("RabbitMQ consumers started")
    except Exception as e:
        logger.error(f"Failed to start consumers: {e}")
    
    # Start weekly aggregation scheduler
    try:
        start_scheduler()
        logger.info("Weekly aggregation scheduler started")
    except Exception as e:
        logger.error(f"Failed to start scheduler: {e}")


@app.get("/")
async def root():
    return {
        "service": "Athena",
        "status": "running",
        "version": "1.0.0"
    }

