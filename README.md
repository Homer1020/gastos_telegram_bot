# Gastos Bot

Bot de Telegram desarrollado en TypeScript para gestionar finanzas personales de forma sencilla: creación de cuentas en múltiples monedas, registro de ingresos y gastos, cambios de divisas entre cuentas y consulta de movimientos.

## Características

- **Gestión de cuentas multimoneda:** Soporte para `USD`, `VES` y `EUR`.
- **Cálculo automático de saldos:** Los balances se calculan dinámicamente a partir del historial de transacciones.
- **Flujos interactivos con botones inline:** Selección de cuentas, confirmación de operaciones y edición del monto recibido en transferencias/cambios.
- **Cambios de moneda entre cuentas:** Calcula y muestra la tasa efectiva de la operación antes de confirmar.
- **Persistencia local con SQLite:** Base de datos gestionada con Drizzle ORM y migraciones automáticas al iniciar el bot.
- **Validación de comandos:** Validación de argumentos de entrada mediante Zod.

## Tecnologías

- **Runtime / Lenguaje:** Node.js + TypeScript (`tsx`)
- **Bot de Telegram:** [grammY](https://grammy.dev/)
- **Base de datos:** SQLite (`better-sqlite3`)
- **ORM y migraciones:** [Drizzle ORM](https://orm.drizzle.team/) y `drizzle-kit`
- **Validación:** [Zod](https://zod.dev/)

## Requisitos previos

- Node.js (v20+ recomendado por el uso de `--env-file`)
- npm
- Un token de bot de Telegram obtenido desde [@BotFather](https://t.me/BotFather)

## Instalación y configuración

1. Clona el repositorio e instala las dependencias:

```bash
npm install
```

2. Crea un archivo `.env` en la raíz del proyecto con el token de tu bot:

```env
BOT_TOKEN=tu_token_de_telegram
```

3. Asegúrate de que exista el directorio `data/` (o se creará `./data/bot.db` al ejecutar las migraciones). Si necesitas generar o aplicar migraciones manualmente:

```bash
npm run db:generate
npm run db:migrate
```

> **Nota:** Al iniciar el bot, `src/db/index.ts` ejecuta automáticamente las migraciones ubicadas en `./drizzle`.

4. Inicia el bot en modo desarrollo:

```bash
npm run dev
```

## Comandos del bot

| Comando | Descripción | Ejemplo |
| --- | --- | --- |
| `/start` | Muestra el mensaje de bienvenida | `/start` |
| `/help` | Lista los comandos disponibles y ejemplos | `/help` |
| `/cuenta <nombre> <USD\|VES\|EUR>` | Crea una nueva cuenta en la moneda indicada | `/cuenta PayPal USD` |
| `/cuentas` | Lista todas tus cuentas con su saldo actual | `/cuentas` |
| `/gasto <monto> [descripción]` | Registra un gasto seleccionando la cuenta | `/gasto 100 Compra de comida` |
| `/ingreso <monto> [descripción]` | Registra un ingreso seleccionando la cuenta | `/ingreso 100 Salario` |
| `/cambio <sale> <entra>` | Transfiere o cambia dinero entre dos cuentas | `/cambio 100 25` |
| `/movimientos` | Muestra los últimos 5 movimientos de una cuenta | `/movimientos` |

## Scripts disponibles

- `npm run dev`: Ejecuta el bot en modo watch cargando las variables de `.env`.
- `npm run db:generate`: Genera nuevas migraciones de Drizzle a partir de `src/db/schema.ts`.
- `npm run db:migrate`: Aplica las migraciones pendientes sobre `./data/bot.db`.

## Estructura del proyecto

```text
├── data/                    # Base de datos SQLite (bot.db)
├── drizzle/                 # Migraciones SQL generadas por Drizzle Kit
├── drizzle.config.ts        # Configuración de Drizzle Kit
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts             # Punto de entrada y arranque del bot
    ├── bot.ts               # Configuración del bot, middlewares y comandos base
    ├── db/
    │   ├── index.ts         # Conexión SQLite (WAL) y ejecución de migraciones
    │   ├── schema.ts        # Tablas: users, accounts, transactions
    │   └── repo.ts          # Consultas, cálculo de saldos y operaciones CRUD
    ├── drafts/              # Estados temporales en memoria para flujos interactivos
    │   ├── transaction.ts
    │   └── transfer.ts
    ├── handlers/            # Manejadores de comandos y callbacks inline
    │   ├── accounts.ts
    │   ├── movements.ts
    │   ├── transactions.ts
    │   └── transfers.ts
    ├── schemes/             # Esquemas de validación Zod para comandos
    │   ├── accounts.ts
    │   ├── index.ts
    │   ├── movement.ts
    │   ├── transaction.ts
    │   └── transfer.ts
    └── utils/               # Utilidades de formato de fechas y cálculo monetario
        ├── date.ts
        └── money.ts
```

## Modelo de datos

El esquema en `src/db/schema.ts` define tres tablas principales:

- **`users`**: Almacena los usuarios identificados por su ID de Telegram (`id`).
- **`accounts`**: Cuentas asociadas a cada usuario con `name` y `currency` (`USD`, `VES` o `EUR`).
- **`transactions`**: Movimientos de tipo `income`, `expense` o `transfer`. Los montos se almacenan como enteros (centavos) y el saldo de cada cuenta se calcula dinámicamente sumando ingresos/transferencias entrantes y restando gastos/transferencias salientes.
