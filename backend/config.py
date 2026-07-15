from pathlib import Path

from pydantic_settings import BaseSettings

ENV_FILE = Path(__file__).resolve().with_name(".env")


class Settings(BaseSettings):
    mistral_api_key: str
    fitbit_client_id: str
    fitbit_client_secret: str
    fitbit_redirect_uri: str = "http://localhost:8000/fitbit/callback"
    frontend_url: str = "http://localhost:3000"
    secret_key: str = "change_me"

    model_config = {"env_file": ENV_FILE, "extra": "ignore"}


settings = Settings()
