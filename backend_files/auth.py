from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash, check_password_hash
from models import get_db

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    """Inscription d'un nouvel utilisateur."""
    data = request.get_json()

    username = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if not username or not password:
        return jsonify({"error": "Nom d'utilisateur et mot de passe requis."}), 400

    if len(password) < 6:
        return jsonify({"error": "Le mot de passe doit contenir au moins 6 caractères."}), 400

    hashed = generate_password_hash(password)

    conn = get_db()
    try:
        conn.execute(
            "INSERT INTO users (username, password) VALUES (?, ?)",
            (username, hashed),
        )
        conn.commit()
    except Exception:
        conn.close()
        return jsonify({"error": "Ce nom d'utilisateur est déjà pris."}), 409
    finally:
        conn.close()

    return jsonify({"message": "Compte créé avec succès."}), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    """Connexion — retourne un token JWT."""
    data = request.get_json()

    username = (data.get("username") or "").strip()
    password = (data.get("password") or "").strip()

    if not username or not password:
        return jsonify({"error": "Nom d'utilisateur et mot de passe requis."}), 400

    conn = get_db()
    user = conn.execute(
        "SELECT * FROM users WHERE username = ?", (username,)
    ).fetchone()
    conn.close()

    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Identifiants incorrects."}), 401

    token = create_access_token(identity=str(user["id"]))
    return jsonify({"token": token, "username": user["username"]}), 200
