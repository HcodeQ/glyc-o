"""Run the FastAPI backend with ``python -m app.main``."""

import uvicorn

from backend.main import app


def main() -> None:
    uvicorn.run(app, host="0.0.0.0", port=8000)


if __name__ == "__main__":
    main()
