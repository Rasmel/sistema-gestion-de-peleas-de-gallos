# Sistema de Gestión de Peleas

Este es un sistema web basado en Node.js con arquitectura MVC para la gestión de torneos de peleas, incluyendo registro de equipos/peleadores y sorteo automático.

## Requisitos Previos

- **Node.js**: Instalado en tu sistema.
- **XAMPP** (o cualquier servidor MySQL): Para la base de datos.
- **Git** (Opcional): Para control de versiones.

## Configuración e Instalación

1.  **Instalar Dependencias**
    Abre una terminal en la carpeta raíz del proyecto y ejecuta:
    ```bash
    npm install
    ```

2.  **Configurar Base de Datos**
    *   Inicia el módulo MySQL en XAMPP.
    *   Ve a `http://localhost/phpmyadmin`.
    *   Crea una base de datos vacía (opcional, o deja que el script la cree si tienes permisos) o simplemente importa el archivo.
    *   **Importar SQL**: En phpMyAdmin, selecciona la opción "Importar" y elige el archivo `database.sql` ubicado en la raíz de este proyecto. Esto creará la base de datos `fight_management`, las tablas y el usuario administrador.

3.  **Configurar Variables de Entorno**
    El archivo `config/database.js` intenta leer variables de un archivo `.env` o usa valores por defecto (user: 'root', pass: '', db: 'fight_management'). 
    Si tu MySQL tiene contraseña, crea un archivo `.env` en la raíz:
    ```
    DB_HOST=localhost
    DB_USER=root
    DB_PASSWORD=tu_contraseña
    DB_NAME=fight_management
    SESSION_SECRET=algo_secreto
    ```

## Ejecución

Para iniciar el servidor:

```bash
npm start
```

O directamente:
```bash
node app.js
```

El servidor iniciará en `http://localhost:3000`.

## Uso

1.  **Login**: Accede a `http://localhost:3000`. Las credenciales por defecto son:
    *   **Usuario**: `admin`
    *   **Contraseña**: `admin123`
2.  **Dashboard**: Desde aquí puedes ver los listados y acceder a las funciones principales.
3.  **Registro Unificado**: Registra nuevos equipos y sus peleadores.
4.  **Generar Peleas**: Ejecuta el algoritmo de emparejamiento.

## Estructura del Proyecto

*   `models/`: Lógica de base de datos.
*   `controllers/`: Lógica de negocio.
*   `routes/`: Definición de rutas y endpoints.
*   `views/`: Plantillas HTML/EJS.
*   `public/`: Archivos estáticos (CSS, JS cliente).
