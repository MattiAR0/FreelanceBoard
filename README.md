# FreelanceBoard

Plataforma de gestión de proyectos para freelancers. Permite organizar tareas con un tablero Kanban, compartir el avance con clientes mediante un portal dedicado o enlaces públicos, y adjuntar imágenes a cada tarea para mostrar progreso visual.

## Funcionalidades

**Para el freelancer:**
- Registro e inicio de sesión con JWT (access + refresh token)
- Dashboard con estadísticas y listado de proyectos
- Cambio de estado de proyectos (Activo / Pausado / Completado / Archivado)
- Tablero Kanban con drag-and-drop para gestionar tareas (Por hacer, En progreso, En revisión, Entregado)
- Creación de tareas con etiquetas, fechas estimadas e imágenes adjuntas
- Subida de imágenes a Cloudinary desde el modal de detalle o al crear la tarea
- Gestión de clientes con invitación por enlace público

**Para el cliente:**
- Portal autenticado (`/portal`) para ver el avance de sus proyectos en tiempo real
- Vista pública por token (`/cliente/:token`) sin necesidad de cuenta
- Visualización de imágenes adjuntas por tarea con lightbox de pantalla completa
- Sugerencia de tareas directamente desde el portal

## Tecnologías

### Frontend
- **React 19** con TypeScript
- **Vite 6** como bundler
- **Tailwind CSS 4** para estilos
- **React Router 7** para navegación
- **dnd-kit** para drag-and-drop en el Kanban

### Backend
- **Express 4** con TypeScript
- **Prisma 6** como ORM (PostgreSQL)
- **Zod** para validación de datos
- **JWT** (jsonwebtoken + bcryptjs) para autenticación
- **Multer** para recepción de archivos multipart
- **Cloudinary** para almacenamiento y transformación de imágenes

### Infraestructura
- **PostgreSQL 16** (Docker Compose)
- **Cloudinary** (servicio externo, free tier disponible)

## Requisitos previos

- Node.js >= 18
- Docker y Docker Compose (para PostgreSQL)
- Cuenta de Cloudinary (gratuita en [cloudinary.com](https://cloudinary.com))

## Instalación

```bash
# 1. Clonar el repositorio
git clone <url-del-repo>
cd FreelanceBoard

# 2. Instalar dependencias
npm install

# 3. Levantar la base de datos
docker compose up -d

# 4. Configurar variables de entorno
cp .env.example server/.env
```

Edita `server/.env` con tus credenciales:

```env
DATABASE_URL="postgresql://freelancer:freelancer123@localhost:5432/freelanceboard"
JWT_SECRET="tu-clave-secreta"
JWT_REFRESH_SECRET="tu-clave-refresh-secreta"
CLOUDINARY_CLOUD_NAME="tu-cloud-name"
CLOUDINARY_API_KEY="tu-api-key"
CLOUDINARY_API_SECRET="tu-api-secret"
```

```bash
# 5. Ejecutar migraciones y seed
npm run db:migrate -w server
npm run db:seed -w server

# 6. Iniciar en modo desarrollo
npm run dev
```

La aplicación estará disponible en:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001

## Credenciales de demo

Después de ejecutar el seed:

| Rol | Email | Contraseña |
|-----|-------|------------|
| Freelancer | `demo@freelanceboard.dev` | `password123` |

Vista pública del cliente de prueba: http://localhost:5173/cliente/demo-client-token

## Estructura del proyecto

```
FreelanceBoard/
├── client/                 # Frontend React
│   └── src/
│       ├── components/     # KanbanBoard, TaskCard, Modal, ImageLightbox...
│       ├── context/        # AuthContext
│       ├── lib/            # api.ts (apiFetch, apiUpload)
│       └── pages/          # Dashboard, Project, ClientPortal, ClientPublic
├── server/                 # Backend Express
│   ├── prisma/
│   │   ├── schema.prisma   # Modelos: User, Client, Project, Task, TaskAttachment
│   │   ├── migrations/
│   │   └── seed.ts
│   └── src/
│       ├── lib/            # prisma, jwt, cloudinary
│       ├── middleware/     # auth, errorHandler
│       └── routes/         # auth, clients, projects, tasks, clientPortal
├── docker-compose.yml
└── package.json            # Workspaces (client + server)
```

## Scripts disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Inicia servidor y cliente en paralelo |
| `npm run dev:server` | Solo el servidor (con hot reload) |
| `npm run dev:client` | Solo el cliente (Vite) |
| `npm run db:migrate -w server` | Ejecutar migraciones de Prisma |
| `npm run db:seed -w server` | Poblar la base de datos con datos demo |
| `npm run db:studio -w server` | Abrir Prisma Studio (GUI de la BD) |
