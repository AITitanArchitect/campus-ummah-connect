# Muslim Community — Campus Ummah Connect

A trust-first digital support network for Muslim university students, leaders, alumni, and Ustadh (religious mentors), built with **React + Vite + Tailwind/shadcn-ui** and **Django + Django REST Framework + PostgreSQL**.

## Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (`campus-ummah-connect/`)
- **Backend**: Django 6, Django REST Framework, SimpleJWT (`muslim-community-backend/`)
- **Database**: PostgreSQL (`muslim_community_db`)

## Local Development

### 1. Backend (Django + PostgreSQL)

```bash
cd ../muslim-community-backend
venv/bin/python manage.py migrate
venv/bin/python manage.py runserver 127.0.0.1:8000
```

### 2. Frontend (React + Vite)

```bash
npm install
npm run dev
```
