from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    db_host: str = "postgres"
    db_port: int = 5432
    db_user: str = "postgres"
    db_password: str = "postgres"
    db_name: str = "synapse"
    database_url: Optional[str] = None

    # Redis
    redis_url: str = "redis://redis:6379"

    # RabbitMQ
    rabbitmq_url: str = "amqp://admin:admin@rabbitmq:5672"
    rabbitmq_user: str = "admin"
    rabbitmq_pass: str = "admin"

    # AI Services
    gemini_api_key: Optional[str] = None
    hf_api_token: Optional[str] = None

    # Service Config
    log_level: str = "INFO"
    environment: str = "development"

    class Config:
        env_file = ".env"
        case_sensitive = False

    @property
    def get_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        return f"postgresql://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"


settings = Settings()

