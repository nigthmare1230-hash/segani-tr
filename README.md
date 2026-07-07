# SEGANI-TR — Sistema de Avisos Institucionales en Tiempo Real
**Carrera de Ingeniería Informática — UATF, Potosí, Bolivia**
**Autor:** Christopher Joy Flores Sullca

Stack: NestJS + WebSockets · Vue 3 / Vite / TS / Pinia · PostgreSQL (puerto 5433)

> ✅ Compilado y verificado: `nest build`, `vue-tsc -b` y `vite build` corren sin errores.

---

## 1. Arranque rápido (Windows 10)

### Backend
```
cd backend
npm install
copy .env.example .env
```
Edita `.env` con tus credenciales de PostgreSQL. Luego:
```
npm run seed
npm run start:dev
```
API disponible en: `http://localhost:3000/api`

### Frontend
```
cd frontend
npm install
npm run dev
```
Disponible en: `http://localhost:5173`
Vite también muestra una URL de red (ej: `http://192.168.1.X:5173`) para acceder desde el celular en la misma WiFi.

---

## 2. Credenciales del seed

| Rol        | Correo                       | Contraseña     |
|------------|------------------------------|----------------|
| Director   | director@uatf.edu.bo         | Director123    |
| Secretaria | secretaria@uatf.edu.bo       | Secretaria123  |
| Estudiante | estudiante@uatf.edu.bo       | Estudiante123  |

El seed también crea: 4 roles, semestres 1°–9° + GLOBAL, y 34 eventos del Calendario Académico 2026.

---

## 3. Modelo de datos (3FN)

```
ROL              (id_rol PK, nombre_rol)
USUARIO          (id_usuario PK, nombre_completo, correo_institucional UQ,
                  contrasenia_hash, id_rol FK, id_semestre_activo FK nullable)
SEMESTRE         (id_semestre PK, nombre_semestre)        -- '1'..'9', 'GLOBAL'
AVISO            (id_aviso PK, titulo, contenido, categoria, prioridad_alerta,
                  aula_reposicion, enlace_virtual, fecha_publicacion, id_emisor FK)
ADJUNTO          (id_adjunto UUID PK, url_archivo, tipo_mimetype, id_aviso FK CASCADE)
AVISO_SEMESTRE   (id_aviso PK+FK, id_semestre PK+FK)
LECTURA          (id_usuario PK+FK, id_aviso PK+FK, fecha_lectura PK)
EVENTO_CALENDARIO (id_evento PK, titulo, descripcion, fecha_inicio, fecha_fin,
                   categoria, genera_aviso, aviso_publicado, responsable)
AUDITORIA_LOGS   (id_log PK, accion, entidad, entidad_id, id_usuario FK, detalles JSONB, fecha)
```

---

## 4. Reglas de negocio

### 4.1 Validación condicional
`SUSPENSION` y `CAMBIO_HORARIO` requieren `aulaReposicion` o `enlaceVirtual` (al menos uno). Implementado con `@ValidateIf` en el DTO.

### 4.2 Control de ruido visual (WebSocket Gateway)
- **Director** con `prioridadAlerta=true` → toast sonoro/bloqueante en el feed
- **Secretaria** → siempre entrega silenciosa, sin importar el flag

### 4.3 Permisos de edición/eliminación
El emisor original o cualquier Director puede editar/eliminar un aviso. Secretaria no puede tocar avisos del Director.

### 4.4 Auditoría
Registra: `LOGIN`, `CREAR_AVISO`, `EDITAR_AVISO`, `ELIMINAR_AVISO`, `EDITAR_PERFIL`, `CAMBIAR_CONTRASENIA`. Solo visible para Director con filtros por acción y fecha.

### 4.5 Adjuntos (HU-05)
Hasta 5 archivos por aviso. Tipos: PDF, PNG, JPG. Máximo 5MB por archivo. ON DELETE CASCADE.

### 4.6 Suscripción por semestre (HU-03)
El estudiante configura su semestre en "Mi perfil". El feed filtra automáticamente mostrando solo avisos de su semestre + Globales. El campo `id_semestre_activo` en `USUARIO` persiste la preferencia.

### 4.7 Seguridad
- **Rate limiting**: máximo 10 intentos de login por minuto por IP (`@nestjs/throttler`). Responde `429 Too Many Requests` al superarlo.
- **Helmet**: headers HTTP de seguridad (X-Frame-Options, X-Content-Type-Options, HSTS, etc.).
- **JWT**: autenticación sin estado en todos los endpoints y en el handshake del WebSocket.
- **bcryptjs**: hashing de contraseñas con salt automático.

### 4.8 Calendario académico con cron job
34 eventos del Calendario 2026 precargados en el seed. Cron job diario a las **08:00 hs (Bolivia)** publica avisos automáticos para eventos con `generaAviso=true`. El Director puede activar/desactivar el aviso de cada evento con un toggle directo en la tarjeta.

---

## 5. Importación masiva desde Excel

Acceder desde el menú "Importar Excel" (solo Director).

| Tipo       | Endpoint                        | Plantilla disponible en                    |
|------------|----------------------------------|--------------------------------------------|
| Semestres  | POST /api/importacion/semestres  | GET /api/importacion/plantilla/semestres   |
| Usuarios   | POST /api/importacion/usuarios   | GET /api/importacion/plantilla/usuarios    |

**Columnas del Excel de usuarios:**
`NombreCompleto` | `CorreoInstitucional` | `Contrasenia` | `Rol`

Roles válidos: `Director`, `Secretaria`, `Estudiante`, `Docente`

---

## 6. PWA — Instalación en celular

1. Conectar el celular a la misma WiFi que la PC
2. Abrir Chrome en el celular y entrar a `http://192.168.X.X:5173` (la URL de red que muestra Vite)
3. Aparece el banner "Instalar SEGANI-TR" en la parte inferior
4. Tocar "Instalar" → el sistema queda como app con ícono en la pantalla de inicio

---

## 7. WebSockets — eventos

| Evento             | Cuándo se emite                      | Payload                              |
|--------------------|---------------------------------------|--------------------------------------|
| `nuevo_aviso`      | Al crear un aviso                    | Aviso + `alertaSonora` resuelto      |
| `aviso_actualizado`| Al editar un aviso                   | `{ idAviso, titulo, contenido }`     |
| `aviso_eliminado`  | Al eliminar un aviso                 | `{ idAviso }`                        |
| `error_auth`       | Handshake sin JWT válido             | `{ mensaje }`                        |

---

## 8. Colores por emisor en el feed

El borde izquierdo de cada tarjeta identifica visualmente al emisor:

| Rol        | Color         |
|------------|---------------|
| Director   | Azul UATF `#1a3a5c` |
| Secretaria | Violeta `#7c3aed`   |

---

## 9. Estructura de carpetas

```
segani-tr/
├── backend/src/
│   ├── main.ts                    ← Helmet + CORS + ValidationPipe
│   ├── app.module.ts              ← ThrottlerModule + ScheduleModule
│   ├── auth/                      ← Login con rate limiting (10/min)
│   ├── avisos/
│   │   ├── gateways/avisos.gateway.ts  ← WebSocket autenticado
│   │   └── dto/create-aviso.dto.ts     ← Validación condicional
│   ├── calendario/                ← Cron job 08:00 Bolivia
│   ├── importacion/               ← Excel de semestres y usuarios
│   ├── auditoria/                 ← Log de acciones (solo Director)
│   └── usuarios/                  ← Perfil + semestre activo
└── frontend/src/
    ├── stores/auth.ts             ← idSemestreActivo persistido
    ├── composables/useAvisosSocket.ts
    ├── composables/usePWA.ts
    └── views/
        ├── FeedView.vue           ← Colores por emisor + filtro semestre
        ├── PublicarAvisoView.vue
        ├── CalendarioView.vue     ← Toggle aviso auto
        ├── ImportacionView.vue
        ├── AuditoriaView.vue
        └── PerfilView.vue         ← Selector semestre activo
```

---

## 10. Verificación final

- `npx nest build` → sin errores
- `npx vue-tsc -b` → sin errores de tipos
- `npx vite build` → build de producción exitoso (PWA: 42 entradas precacheadas)
- Rate limiting verificado: 11° intento de login devuelve `429 Too Many Requests`
- Helmet verificado: headers de seguridad presentes en todas las respuestas
- Colores por emisor: borde azul (Director) y violeta (Secretaria) en el feed
- Suscripción por semestre: filtro automático funcional desde "Mi perfil"
