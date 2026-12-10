# Boutique POS

Sistema web de gestión comercial para boutiques. Proyecto personal Full Stack que conecta ventas, caja, compras e inventario, con acceso por roles y reportes del negocio.

## Vista del sistema

### Panel del administrador

Dashboard con indicadores de ventas y navegación administrativa.

![Panel del administrador: dashboard y menú de Boutique POS](docs/images/dashboard.png)

<details>
<summary>Ver el panel del cajero</summary>

Nueva venta con catálogo, carrito y navegación correspondiente al rol cajero.

![Panel del cajero: catálogo y carrito de Nueva venta](docs/images/nueva-venta.png)

</details>

## Funcionalidades

- **Ventas y facturación:** productos por talla y color, búsqueda por nombre, SKU o código de barras y catálogo con carga progresiva de ocho productos.
- **Cobros y caja:** efectivo en córdobas o dólares, cambio en córdobas, registro de pagos con tarjeta, apertura y cierre de caja por usuario.
- **Compras e inventario:** registro de mercadería, actualización de existencias, límites de stock y alertas.
- **Kárdex:** seguimiento de entradas, salidas y restitución del stock al anular ventas.
- **Administración:** productos, categorías, variantes, clientes, proveedores, usuarios y configuración de la empresa.
- **Reportes:** ventas y ganancias brutas por período, con exportación a Excel.
- **Interfaz:** modos claro y oscuro y adaptación a distintos tamaños de pantalla.

## Tecnologías

| Área | Herramientas |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Base UI y CSS propio |
| Backend | Java 21, Spring Boot, Spring Data JPA / Hibernate y JdbcClient |
| Datos e imágenes | PostgreSQL, Liquibase y Supabase Storage |
| Seguridad | Keycloak, OpenID Connect, OAuth 2.0, JWT y Spring Security |
| Pruebas y herramientas | JUnit, Mockito, MockMvc, Node.js Test Runner, ESLint, Maven, Docker Compose y Git |

El backend es un **monolito modular**, organizado por funcionalidades y separado en controladores, servicios y repositorios. React se comunica con la API REST mediante JWT. Keycloak gestiona las credenciales; las contraseñas de los usuarios no se almacenan en las tablas del POS.

## Roles

| Rol | Acceso |
| --- | --- |
| **Administrador** | Administración del sistema, compras, usuarios, reportes y anulación de ventas según las reglas de caja. Consulta las ventas de su sucursal. |
| **Cajero** | Registro y consulta de sus ventas, manejo de su caja, atención de clientes y consulta de catálogo e inventario. |

Cada usuario opera con una sucursal asignada y una sesión de caja propia. Los permisos se validan también en el backend.

<details>
<summary><strong>Modelo de datos principal</strong></summary>

El inventario se controla por variante y sucursal. Las ventas y compras conservan sus detalles, y el kárdex registra los movimientos de existencias.

```mermaid
erDiagram
    EMPRESA ||--o{ SUCURSAL : agrupa
    SUCURSAL ||--o{ USUARIO : asigna
    SUCURSAL ||--o{ INVENTARIO : mantiene
    PRODUCTO ||--o{ VARIANTE_PRODUCTO : ofrece
    VARIANTE_PRODUCTO ||--o{ INVENTARIO : registra
    INVENTARIO ||--o{ MOVIMIENTO_INVENTARIO : genera
    USUARIO ||--o{ SESION_CAJA : abre
    SESION_CAJA ||--o{ VENTA : registra
    CLIENTE o|--o{ VENTA : identifica
    VENTA ||--|{ DETALLE_VENTA : contiene
    VARIANTE_PRODUCTO ||--o{ DETALLE_VENTA : se_vende_en
    PROVEEDOR o|--o{ INGRESO : abastece
    INGRESO ||--|{ DETALLE_INGRESO : contiene
    VARIANTE_PRODUCTO ||--o{ DETALLE_INGRESO : se_recibe_en
```

Modelo resumido. El esquema completo está en las [migraciones de Liquibase](backend/src/main/resources/db/changelog/changes).

</details>

<details>
<summary><strong>Configuración y ejecución local</strong></summary>

**Requisitos:** Java 21, Node.js 24, npm y Docker Desktop con Compose. El repositorio incluye Maven Wrapper.

1. Crear `docker/.env` con `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `KEYCLOAK_DB_PASSWORD`, `KEYCLOAK_ADMIN_USERNAME` y `KEYCLOAK_ADMIN_PASSWORD` propios.
2. Crear `backend/.env` con el mismo `APP_DB_PASSWORD`. Configurar `KEYCLOAK_ADMIN_CLIENT_ID` y `KEYCLOAK_ADMIN_CLIENT_SECRET` para administrar cuentas desde el POS. Las demás direcciones locales tienen valores por defecto en [application.yaml](backend/src/main/resources/application.yaml).
3. Para subir imágenes, configurar también `SUPABASE_URL`, `SUPABASE_SECRET_KEY` y `SUPABASE_STORAGE_BUCKET`, con un bucket de lectura pública. Las claves de servidor permanecen únicamente en el backend.

Desde la raíz del repositorio, iniciar PostgreSQL y Keycloak:

```powershell
docker compose -f docker/compose.yaml up -d
```

En la consola de Keycloak (`http://localhost:9081/admin/`), seleccionar el realm `boutique` y crear un cliente administrativo, por ejemplo `boutique-admin`, con autenticación de cliente y cuenta de servicio. Asignarle los roles de `realm-management`: `manage-users`, `view-users`, `query-users` y `view-realm`. Copiar su nombre y secreto a las variables del backend indicadas arriba.

El cliente público `boutique-ui`, los roles `ADMIN` y `CAJERO` y la audiencia `boutique-api` ya se incluyen en el realm de importación. No se incluyen usuarios del POS. Para utilizar el login personalizado, seleccionar el tema `boutique` en la configuración de temas del realm.

Iniciar el backend en una terminal:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

En otra terminal, desde la raíz, iniciar el frontend:

```powershell
cd UI
npm ci
npm run dev
```

**Direcciones locales:** frontend `http://localhost:5173`, API `http://localhost:8080/api` y PostgreSQL `localhost:5433`.

En una instalación nueva, crear en Keycloak una cuenta inicial con rol `ADMIN`; iniciar sesión y preparar empresa y sucursal desde `/configuracion/empresa` y `/configuracion/sucursales`. Luego crear desde **Usuarios** una cuenta administrativa diferente vinculada a esa sucursal. Verificar su acceso y deshabilitar la cuenta inicial desde Keycloak. Las operaciones comerciales requieren un usuario local activo y una sucursal asignada.

Antes de vender, configurar una serie de factura, registrar productos y variantes, ingresar existencias mediante compras y abrir caja. Liquibase aplica las migraciones al iniciar el backend. La configuración de Docker corresponde al entorno de desarrollo local; los archivos `.env` están excluidos de Git.

</details>

<details>
<summary><strong>Pruebas y calidad</strong></summary>

Backend, desde `backend`:

```powershell
.\mvnw.cmd test
```

Frontend, desde `UI`:

```powershell
npm test
npm run lint
npm run build
```

Las pruebas específicas de consultas PostgreSQL se habilitan con las variables de entorno indicadas en sus clases de prueba. No se ejecutan por defecto.

</details>

## Autor

**Byron David Sandoval González** · [GitHub](https://github.com/byron-sandoval)

