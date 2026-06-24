# Task Manager Full-Stack

Application web de gestion de tâches avec authentification JWT, API REST et base de données SQL.

## Stack technique

- **Backend** : Python · Flask · SQLite · JWT
- **Frontend** : HTML · CSS · JavaScript vanilla

## Fonctionnalités

- Inscription et connexion sécurisée (JWT + hash bcrypt)
- Créer, modifier, supprimer des tâches
- Filtrer par statut (À faire / En cours / Terminé) et priorité (Haute / Moyenne / Basse)
- Date d'échéance par tâche
- Statistiques en temps réel
- Interface responsive (mobile, tablette, desktop)

## Structure du projet

```
task-manager/
├── backend/
│   ├── app.py            # Point d'entrée Flask
│   ├── models.py         # Initialisation SQLite
│   ├── auth.py           # Routes /auth (register, login)
│   ├── routes.py         # Routes /tasks (CRUD)
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
└── README.md
```

## Installation et lancement

### Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Sur Windows : venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Puis modifie .env avec ta propre clé secrète
python app.py
```

L'API démarre sur `http://localhost:5000`.

### Frontend

Ouvrir `frontend/index.html` dans un navigateur, ou lancer un serveur local :

```bash
cd frontend
python -m http.server 8080
```

Puis aller sur `http://localhost:8080`.

## API REST

| Méthode | Route | Description |
|---|---|---|
| POST | `/auth/register` | Créer un compte |
| POST | `/auth/login` | Se connecter (retourne un token JWT) |
| GET | `/tasks` | Lister ses tâches (filtres: `status`, `priority`) |
| POST | `/tasks` | Créer une tâche |
| PUT | `/tasks/:id` | Modifier une tâche |
| DELETE | `/tasks/:id` | Supprimer une tâche |

Toutes les routes `/tasks` nécessitent un header `Authorization: Bearer <token>`.

## Choix techniques

- **SQLite** pour la simplicité de déploiement (pas de serveur BDD externe nécessaire)
- **JWT** pour une authentification stateless côté API
- **Flask-CORS** pour permettre les requêtes cross-origin entre frontend et backend
- **Werkzeug** pour le hachage sécurisé des mots de passe (bcrypt)

## Auteur

Rogith Ranjith — [github.com/RogithRanjith](https://github.com/RogithRanjith)
