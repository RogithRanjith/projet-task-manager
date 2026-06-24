import os
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv
from models import init_db
from auth import auth_bp
from routes import tasks_bp

load_dotenv()  # Charge les variables depuis le fichier .env

app = Flask(__name__)

# ── Configuration ────────────────────────────────────────────────────────────
app.config["JWT_SECRET_KEY"] = os.environ.get(
    "JWT_SECRET_KEY", "dev-secret-key-do-not-use-in-production"
)
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 86400  # 24h en secondes

# ── Extensions ───────────────────────────────────────────────────────────────
CORS(app)          # Autorise les requêtes cross-origin (frontend <-> backend)
JWTManager(app)

# ── Blueprints ────────────────────────────────────────────────────────────────
app.register_blueprint(auth_bp, url_prefix="/auth")
app.register_blueprint(tasks_bp, url_prefix="/tasks")

# ── Initialisation de la BDD ─────────────────────────────────────────────────
init_db()


@app.route("/")
def index():
    return {"message": "Task Manager API — v1.0"}, 200


if __name__ == "__main__":
    app.run(debug=True, port=5000)
