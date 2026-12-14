# Sistema de Gestión de Peleas

Sistema web desarrollado con **Node.js**, **Express** y **MySQL** bajo arquitectura **MVC** para la administración de torneos de peleas de gallos: gestión de propietarios, galpones (equipos), peleadores (colores), control de pesos en sistema anglosajón (`Lbs.Oz`) y generación automática de emparejamientos.

---

## Características

- **Autenticación con sesiones**: Login protegido con `express-session` y contraseñas encriptadas con `bcrypt`.
- **Dashboard centralizado**: Visualización de propietarios, galpones y peleadores registrados con su peso formateado en `Lbs.Oz`.
- **Registro unificado y CRUD completo**: Alta/edición conjunta de propietario, ciudad, galpón y múltiples peleadores en una sola operación transaccional con validación previa.
- **Control estricto de pesos**: Validación en formato `Libras.Onzas` (por ejemplo `3.12` = 3 lb 12 oz) y normalización interna a onzas totales.
- **Emparejamiento automático inteligente**: Algoritmo heurístico para generar peleas balanceadas por peso y restricciones de ciudad o galpón, mostrando también los peleadores que quedaron sin pareja.
- **Base de datos lista con Docker**: Incluye `docker-compose.yml` para levantar MySQL 8.0 e inicializar automáticamente el esquema y datos de ejemplo desde `database.sql`.

---

## Funciones y Lógica del Sistema

### 1. Autenticación y Sesiones (`controllers/authController.js`, `routes/auth.js`)
- Las rutas protegidas (`/dashboard`, `/api/dashboard`, `/teams/*`, `/fights/*`) verifican `req.session.userId`.
- Al iniciar sesión en `POST /auth/login`, se busca el usuario en la tabla `users` y se valida la contraseña contra el hash `bcrypt` almacenado.
- Al cerrar sesión (`GET /auth/logout`), se destruye la sesión activa y redirige al inicio.

### 2. Sistema de Pesos (`toTotalOz` y `fromTotalOz` en `controllers/teamController.js`)
- El usuario ingresa el peso en formato anglosajón **`Lbs.Oz`** (ejemplo: `3.10` significa **3 libras y 10 onzas**).
- Las onzas solo pueden estar entre **`0` y `15`** (`oz >= 0 && oz <= 15`). Valores como `3.16` o de más de 2 dígitos decimales son rechazados.
- Internamente, todo peso se normaliza y guarda en `fighters.weight_oz` como **onzas totales**:
  $$\text{weight\_oz} = (\text{libras} \times 16) + \text{onzas}$$
  Por ejemplo, `3.12` $\rightarrow$ $(3 \times 16) + 12 = 60\text{ oz}$.
- Al consultar el dashboard o las peleas generadas, `fromTotalOz` reconvierte `weight_oz` a `Lbs.Oz` para mostrarlo en pantalla.

### 3. Registro Unificado y Validación Previa (`registerUnified` en `controllers/teamController.js`)
Antes de escribir en la base de datos, el sistema ejecuta una **fase de validación**:
1. Verifica que existan propietario, ciudad, galpón y al menos un peleador con código, nombre/color y peso válidos.
2. Valida que ningún código de peleador esté repetido dentro del mismo formulario ni asignado a otro galpón en la base de datos (`fighters.code` es único).
3. Si se crea un galpón nuevo, verifica que no exista otro con el mismo nombre.

Superada la validación, crea o actualiza en cascada: **Propietario (`owners`) $\rightarrow$ Galpón (`teams`) $\rightarrow$ Peleadores (`fighters`)**.

### 4. Algoritmo de Generación de Peleas (`generateFights` en `controllers/fightController.js`)
El sorteo de peleas construye un grafo de compatibilidad entre todos los peleadores registrados y aplica una heurística para maximizar la cantidad de peleas válidas:

- **Regla de peso**: La diferencia absoluta de peso entre dos peleadores (`|f1.weight_oz - f2.weight_oz|`) debe ser **`<= 1.0` onza**.
- **Modos de emparejamiento (`matchingMode`)**:
  - **`city` (Por Ciudad)**: Solo permite enfrentar peleadores de **distinta ciudad** (`f1.ciudad_id !== f2.ciudad_id`). Si alguno no tiene ciudad asignada, exige que sean de distinto galpón.
  - **`team` (Por Galpón)**: Permite cualquier enfrentamiento siempre que pertenezcan a **distinto galpón** (`f1.team_id !== f2.team_id`).
- **Heurística de emparejamiento (menor grado primero)**:
  1. En cada iteración, ordena los peleadores disponibles de **menor a mayor cantidad de rivales compatibles** para priorizar a los peleadores más difíciles de emparejar.
  2. Para el peleador seleccionado, elige al mejor rival dando prioridad a la **menor diferencia de peso** y, en caso de empate, al rival que también tenga **menos opciones disponibles**.
  3. Una vez encontrados todos los pares posibles, limpia los registros previos de `fights`, guarda las nuevas peleas y devuelve tanto la lista de peleas como los peleadores que quedaron **sin emparejar (`unpaired`)**.

---

## Requisitos Previos

- **Node.js** (v18 o superior recomendado) y **npm**
- **Docker Desktop** (recomendado, para levantar MySQL automáticamente) **o** un servidor **MySQL 8.0 / XAMPP** local

---

## Configuración e Instalación

### 1. Clonar el repositorio e instalar dependencias
```bash
git clone https://github.com/Rasmel/sistema-gestion-de-peleas-de-gallos.git
cd sistema-gestion-de-peleas-de-gallos
npm install
```

### 2. Configurar variables de entorno
Copia el archivo de ejemplo `.env.example` a `.env`:

**En Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**En Linux/macOS:**
```bash
cp .env.example .env
```

Contenido de `.env` (ajusta los valores según tu base de datos):
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=rootpassword
DB_NAME=fight_management
PORT=3000
SESSION_SECRET=your_session_secret
```

### 3. Levantar la base de datos

#### Opción A: Con Docker (Recomendada)
El archivo `docker-compose.yml` levanta MySQL 8.0 en el puerto `3306`, crea la base de datos `fight_management` e importa automáticamente `database.sql` (tablas, usuario administrador y datos ficticios de prueba) en el primer arranque:

```bash
docker compose up -d
```

> Si usas esta opción, asegúrate de que `DB_PASSWORD` en tu `.env` coincida con `MYSQL_ROOT_PASSWORD` en `docker-compose.yml` (`rootpassword` por defecto).

#### Opción B: Con MySQL local / XAMPP
1. Inicia MySQL (por ejemplo desde XAMPP).
2. Abre phpMyAdmin (`http://localhost/phpmyadmin`) o tu cliente MySQL.
3. Importa el archivo `database.sql` ubicado en la raíz del proyecto.
4. Ajusta `DB_USER` y `DB_PASSWORD` en `.env` según tu configuración local (en XAMPP por defecto suele ser `root` y contraseña vacía).

---

## Ejecución

Inicia el servidor de Node.js:
```bash
npm start
```

Luego abre en tu navegador:
- **URL:** `http://localhost:3000`
- **Usuario por defecto:** `admin`
- **Contraseña por defecto:** `admin123`

---

## Estructura del Proyecto

```text
├── config/
│   └── database.js         # Pool de conexiones MySQL (mysql2/promise)
├── controllers/
│   ├── authController.js   # Login, logout y control de sesión
│   ├── teamController.js   # CRUD de propietarios/galpones/peleadores y lógica Lbs.Oz
│   └── fightController.js  # Algoritmo de emparejamiento y listado de peleas
├── models/
│   ├── user.js             # Consultas de usuarios
│   ├── owner.js            # Consultas de propietarios
│   ├── team.js             # Consultas de galpones
│   ├── fighter.js          # Consultas de peleadores
│   └── fight.js            # Consultas de peleas
├── routes/
│   ├── index.js            # Ruta raíz, dashboard y API de dashboard
│   ├── auth.js             # Rutas de autenticación
│   ├── teams.js            # Rutas de registro y gestión de equipos/peleadores
│   └── fights.js           # Rutas de generación y consulta de peleas
├── views/                  # Vistas HTML (login, dashboard, registro, peleas, sidebar)
├── public/                 # Recursos estáticos (CSS y JS cliente)
├── app.js                  # Punto de entrada Express y middleware de sesiones
├── database.sql            # Esquema de BD, usuario admin y datos ficticios de prueba
├── docker-compose.yml      # Servicio MySQL 8.0 con volumen persistente
├── .env.example            # Plantilla de variables de entorno
└── package.json            # Dependencias y script de inicio
```

