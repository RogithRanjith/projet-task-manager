from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import get_db

tasks_bp = Blueprint("tasks", __name__)

VALID_STATUSES = {"todo", "in_progress", "done"}
VALID_PRIORITIES = {"low", "medium", "high"}


def task_to_dict(row):
    """Convertit une ligne SQLite en dictionnaire."""
    return {
        "id":          row["id"],
        "title":       row["title"],
        "description": row["description"],
        "status":      row["status"],
        "priority":    row["priority"],
        "due_date":    row["due_date"],
        "created_at":  row["created_at"],
        "updated_at":  row["updated_at"],
    }


# ── GET toutes les tâches de l'utilisateur ──────────────────────────────────
@tasks_bp.route("", methods=["GET"])
@jwt_required()
def get_tasks():
    user_id = get_jwt_identity()

    status   = request.args.get("status")
    priority = request.args.get("priority")

    query  = "SELECT * FROM tasks WHERE user_id = ?"
    params = [user_id]

    if status and status in VALID_STATUSES:
        query += " AND status = ?"
        params.append(status)

    if priority and priority in VALID_PRIORITIES:
        query += " AND priority = ?"
        params.append(priority)

    query += " ORDER BY created_at DESC"

    conn  = get_db()
    rows  = conn.execute(query, params).fetchall()
    conn.close()

    return jsonify([task_to_dict(r) for r in rows]), 200


# ── POST créer une tâche ────────────────────────────────────────────────────
@tasks_bp.route("", methods=["POST"])
@jwt_required()
def create_task():
    user_id = get_jwt_identity()
    data    = request.get_json()

    title = (data.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Le titre est obligatoire."}), 400

    description = (data.get("description") or "").strip()
    status      = data.get("status", "todo")
    priority    = data.get("priority", "medium")
    due_date    = data.get("due_date")

    if status not in VALID_STATUSES:
        return jsonify({"error": "Statut invalide."}), 400
    if priority not in VALID_PRIORITIES:
        return jsonify({"error": "Priorité invalide."}), 400

    conn = get_db()
    cursor = conn.execute(
        """INSERT INTO tasks (user_id, title, description, status, priority, due_date)
           VALUES (?, ?, ?, ?, ?, ?)""",
        (user_id, title, description, status, priority, due_date),
    )
    conn.commit()
    task_id = cursor.lastrowid
    task    = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    return jsonify(task_to_dict(task)), 201


# ── PUT modifier une tâche ──────────────────────────────────────────────────
@tasks_bp.route("/<int:task_id>", methods=["PUT"])
@jwt_required()
def update_task(task_id):
    user_id = get_jwt_identity()
    data    = request.get_json()

    conn = get_db()
    task = conn.execute(
        "SELECT * FROM tasks WHERE id = ? AND user_id = ?", (task_id, user_id)
    ).fetchone()

    if not task:
        conn.close()
        return jsonify({"error": "Tâche introuvable."}), 404

    title       = (data.get("title") or task["title"]).strip()
    description = data.get("description", task["description"])
    status      = data.get("status", task["status"])
    priority    = data.get("priority", task["priority"])
    due_date    = data.get("due_date", task["due_date"])

    if status not in VALID_STATUSES:
        conn.close()
        return jsonify({"error": "Statut invalide."}), 400
    if priority not in VALID_PRIORITIES:
        conn.close()
        return jsonify({"error": "Priorité invalide."}), 400

    conn.execute(
        """UPDATE tasks
           SET title=?, description=?, status=?, priority=?, due_date=?,
               updated_at=datetime('now')
           WHERE id=? AND user_id=?""",
        (title, description, status, priority, due_date, task_id, user_id),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    conn.close()

    return jsonify(task_to_dict(updated)), 200


# ── DELETE supprimer une tâche ──────────────────────────────────────────────
@tasks_bp.route("/<int:task_id>", methods=["DELETE"])
@jwt_required()
def delete_task(task_id):
    user_id = get_jwt_identity()

    conn = get_db()
    task = conn.execute(
        "SELECT * FROM tasks WHERE id = ? AND user_id = ?", (task_id, user_id)
    ).fetchone()

    if not task:
        conn.close()
        return jsonify({"error": "Tâche introuvable."}), 404

    conn.execute("DELETE FROM tasks WHERE id = ? AND user_id = ?", (task_id, user_id))
    conn.commit()
    conn.close()

    return jsonify({"message": "Tâche supprimée."}), 200
