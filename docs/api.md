# API

Описание всех эндпоинтов, используемых фронтендом `v2-dashboard`.

## Базовые сведения

- **Базовый URL:** `http://localhost:8000/api` (см. `src/environments/environment.ts`, поле `apiUrl`).
- **Формат:** JSON (`Content-Type: application/json`), кроме загрузки файлов (`multipart/form-data`).
- **API-ключ:** `Authorization: Bearer {api_key}`, берётся из
  `environment.apiKey` и добавляется к каждому запросу API, в том числе к запросу входа.
- **Токен пользователя:** заголовок `User-Auth` со значением `access_token`, без Bearer.
  Интерцептор удаляет префикс из хранимого пользовательского токена.
- **Ключ админки** — обычный `v2_…` с включённым «Работает только с авторизацией»
  (`with_auth=true`). Команда выпуска: `php artisan api-keys:create-dashboard`.
  Закрытые запросы с таким ключом требуют действительного User-Auth.

## Профиль пользователя

- `GET /profile` возвращает профиль текущего пользователя в `{ data: UserModel }`.
- `PATCH /profile` принимает `name` и `email` и возвращает обновлённый профиль. Для смены электронной почты или пароля требуется `current_password`. Для нового пароля передаются `password` и `password_confirmation`.

### Общие query-параметры листингов

Большинство `index`-эндпоинтов поддерживают:

| Параметр    | Тип             | Описание                     |
| ----------- | --------------- | ---------------------------- |
| `page`      | number          | Номер страницы               |
| `per_page`  | number          | Элементов на страницу        |
| `query`     | string          | Поиск (у товаров — `search`) |
| `sort`      | string          | Поле сортировки              |
| `direction` | `asc` \| `desc` | Направление сортировки       |

---

## Аутентификация

### POST `/login`

Вход в систему.

- **Сервис:** `AuthService.login(email, password, remember = true)`. При включённом «Запомнить меня» токен и профиль остаются в localStorage, иначе используются sessionStorage и сессия вкладки. Пароль не сохраняется; тело запроса не меняется. Выход очищает обе области хранения.
- **Тело запроса:**

```json
{ "email": "user@example.com", "password": "secret" }
```

- **Ответ:** `AuthLoginResponse` — `token_type`, `access_token`, `user` (200), независимо от подключения ключа.
- **Вход с ключом доступа (альтернатива паролю):** отдельная кнопка запрашивает `POST /login/passkey/options` без email/пароля, браузер выбирает discoverable credential через `navigator.credentials.get()`. `POST /login/passkey` отправляет `{ ticket, credential }`, после успешной проверки токен сохраняется согласно «Запомнить меня». Резервный код не является способом входа.
- **Профиль → Безопасность:** `GET /profile/passkey` загружает статус. `POST /profile/passkey/register-options` и `POST /profile/passkey/register` регистрируют ключ через `navigator.credentials.create()` после текущего пароля; 8 резервных кодов видны только после регистрации. Отключение — `POST /profile/passkey/disable-options`, затем `POST /profile/passkey/disable` с подтверждением ключом или кодом. Chrome должен поддерживать WebAuthn JSON API, страница — HTTPS либо localhost.

---

## Атрибуты

Базовый путь: `/attributes/` — сервис `AttributeService`.

| Метод  | Путь               | Описание         | Ответ                     |
| ------ | ------------------ | ---------------- | ------------------------- |
| GET    | `/attributes/`     | Список атрибутов | `AttributesIndexResponse` |
| GET    | `/attributes/{id}` | Атрибут по ID    | `AttributesShowResponse`  |
| POST   | `/attributes/`     | Создать атрибут  | `AttributeShortModel`     |
| PUT    | `/attributes/{id}` | Обновить атрибут | `AttributeShortModel`     |
| DELETE | `/attributes/{id}` | Удалить атрибут  | —                         |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `is_filter` (0 или 1).

---

## Категории

При создании и обновлении доступны поля `seo_title`, `seo_description` и `seo_keywords`. Значения возвращаются в карточке. Пустое поле можно очистить, передав `null`.

Базовый путь: `/categories/` — сервис `CategoriesService`.

| Метод  | Путь               | Описание           | Ответ                      |
| ------ | ------------------ | ------------------ | -------------------------- |
| GET    | `/categories/`     | Список категорий   | `CategoriesIndexResponse`  |
| GET    | `/categories/{id}` | Категория по ID    | `CategoriesShowResponse`   |
| POST   | `/categories/`     | Создать категорию  | `CategoriesCreateResponse` |
| PUT    | `/categories/{id}` | Обновить категорию | `CategoriesUpdateResponse` |
| DELETE | `/categories/{id}` | Удалить категорию  | —                          |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `parent_id`.

---

## Способы оплаты

Страница `/orders/payments` использует `PaymentService` и ресурс `/payments`. Список поддерживает `query`, сортировку и пагинацию. При создании и редактировании передаются `title`, `description` и `position`. По умолчанию записи отображаются по возрастанию позиции.

Редактор заказа загружает варианты через `GET /orders/payment-options` с правом на заказы. Выбранный способ возвращается в поле `payment` заказа, а при сохранении передаётся как `payment_id` (или `null` для очистки).

## Способы доставки

Страница `/orders/deliveries` использует ресурс `/deliveries` для управления способами доставки. В редакторе заказа варианты загружаются через `GET /orders/delivery-options`. При сохранении выбранный способ передаётся в `delivery_id`, а в ответе возвращается в поле `delivery`.

## Файловый менеджер

Базовый путь: `/files` — сервис `FileManagerService`.

| Метод | Путь            | Описание                   | Ответ                             |
| ----- | --------------- | -------------------------- | --------------------------------- |
| GET   | `/files`        | Содержимое директории      | `FileManagerDirectoryResponse`    |
| POST  | `/files/folder` | Создать папку              | `FileManagerCreateFolderResponse` |
| POST  | `/files/upload` | Загрузить файл (multipart) | `FileManagerUploadResponse`       |

- **GET `/files`** — query `path` (путь директории, по умолчанию пустой).
- **POST `/files/folder`** — тело `{ name, path }`.
- **POST `/files/upload`** — `multipart/form-data`: поле `file` (файл), `path` (опционально).

`path` указывается относительно корня файлового менеджера, например `articles/2026`. Для открытия файла используйте `url` из ответа API.

---

## Модули

Базовый путь: `/modules/` — сервис `ModuleService`.

| Метод | Путь                 | Описание                                    | Ответ                  |
| ----- | -------------------- | ------------------------------------------- | ---------------------- |
| GET   | `/modules/`          | Список модулей (требует прав на `accounts`) | `ModulesIndexResponse` |
| GET   | `/modules/available` | Модули, доступные текущему пользователю     | `ModulesIndexResponse` |

`available()` используется в `NavigationComponent` — не требует прав на модуль,
возвращает дерево по `user_permissions` (или всё дерево при `full_access`).

---

## Бэкапы баз данных

Базовый путь: `/backups/` — сервис `BackupService`.

| Метод | Путь                       | Описание                   | Ответ                  |
| ----- | -------------------------- | -------------------------- | ---------------------- |
| GET   | `/backups/`                | Список бэкапов             | `BackupsIndexResponse` |
| POST  | `/backups/`                | Создать новый бэкап        | `BackupModel`          |
| GET   | `/backups/{file}/download` | Скачать файл бэкапа        | бинарный поток         |
| POST  | `/backups/upload`          | Загрузить и восстановить дамп | —                   |
| POST  | `/backups/restore`         | Восстановить базу из дампа | —                      |

**GET `/backups/`** — список файлов дампов в `database/backups`. Ответ:

```json
{
    "data": [
        {
            "name": "dump_2026-11-03_17-19-23.sql.gz",
            "size": 12582912,
            "size_human": "12.00 MB",
            "extension": "gz",
            "path": "database/backups/dump_2026-11-03_17-19-23.sql.gz"
        }
    ]
}
```

**POST `/backups/`** — тело `{ "compress": true, "no_ssl": true }` (оба опциональны).

**GET `/backups/{file}/download`** — отдаёт файл дампа на скачивание (`Content-Disposition: attachment`). `{file}` — имя файла из `database/backups/` (без слэшей).

**POST `/backups/upload`** принимает `multipart/form-data` с полем `file` (`.sql` или `.sql.gz`) и необязательным `no_ssl` (`0` или `1`). Требуется `full_access`. Файл сохраняется под именем `upload_ГГГГ-ММ-ДД_ЧЧ-ММ-СС_UUID` с расширением дампа, затем API восстанавливает из него базу.

**POST `/backups/restore`** — тело:

```json
{ "file": "dump_2026-11-03_17-19-23.sql.gz", "create_database": false, "no_ssl": true }
```

- `file` — имя файла из `database/backups/` или абсолютный путь (обязательный);
- `create_database` — создать БД, если её нет;
- `no_ssl` — отключить TLS/SSL при подключении к БД.

---

## Страницы

Базовый путь: `/pages/` — сервис `PageService`.

Поле `position` (целое число, по умолчанию 0) можно передавать при создании и обновлении страницы и использовать для сортировки списка.

| Метод  | Путь          | Описание          | Ответ                |
| ------ | ------------- | ----------------- | -------------------- |
| GET    | `/pages/`     | Список страниц    | `PagesIndexResponse` |
| GET    | `/pages/{id}` | Страница по ID    | `PagesShowResponse`  |
| POST   | `/pages/`     | Создать страницу  | `PageModel`          |
| PUT    | `/pages/{id}` | Обновить страницу | `PageModel`          |
| DELETE | `/pages/{id}` | Удалить страницу  | —                    |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `tags` (ID тегов страниц через запятую, совпадение хотя бы с одним).

---

## Цены

Базовый путь: `/prices/` — сервис `PriceService`.

| Метод  | Путь           | Описание      | Ответ                 |
| ------ | -------------- | ------------- | --------------------- |
| GET    | `/prices/`     | Список цен    | `PricesIndexResponse` |
| GET    | `/prices/{id}` | Цена по ID    | `PricesShowResponse`  |
| POST   | `/prices/`     | Создать цену  | `PriceModel`          |
| PUT    | `/prices/{id}` | Обновить цену | `PriceModel`          |
| DELETE | `/prices/{id}` | Удалить цену  | —                     |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.

---

## Товары

При создании и обновлении доступны поля `seo_title`, `seo_description` и `seo_keywords`. Значения возвращаются в карточке. Пустое поле можно очистить, передав `null`.

Полная карточка товара содержит необязательный уникальный `alias`. Пустая строка очищает сохранённое значение.

Базовый путь: `/products/` — сервис `ProductService`.

| Метод | Путь             | Описание       | Ответ                   |
| ----- | ---------------- | -------------- | ----------------------- |
| GET   | `/products/`     | Список товаров | `ProductsIndexResponse` |
| GET   | `/products/{id}` | Товар по ID    | `ProductsShowResponse`  |
| POST  | `/products/`     | Создать товар  | `ProductsStoreResponse` |
| PUT   | `/products/{id}` | Обновить товар | `ProductsStoreResponse` |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `categories`, `stores`, `tags`, `attributes`, `prices`.
    - `categories`, `stores`, `tags` — списки ID через запятую. Фильтр по тегам включает товары хотя бы с одним из выбранных тегов.
    - `attributes[0][id]=1&attributes[0][values][0]=5&attributes[0][values][1]=6` — характеристика и массив ID выбранных значений (если `values` не передан — фильтр по наличию характеристики).
    - `prices[0][id]=1&prices[0][min]=100&prices[0][max]=500` — диапазон суммы по типу цены.
- **POST/PUT body:**

```json
{
    "title": "Товар",
    "sku": "SKU-001",
    "categories": [1, 2],
    "attribute_values": [
        { "id": 5, "position": 1 },
        { "attribute_id": 3, "value": "Красный", "position": 2 },
        { "attribute_title": "Материал", "value": "Хлопок", "position": 3 }
    ],
    "prices": [{ "id": 1, "amount": 1500.0 }],
    "stores": [{ "id": 1, "count": 10 }]
}
```

- **`attribute_values`** поддерживает три варианта записи:
    - `{ "id": 5 }` — существующее значение атрибута;
    - `{ "attribute_id": 3, "value": "Красный" }` — новое значение для существующего атрибута (создаётся при отсутствии);
    - `{ "attribute_title": "Материал", "value": "Хлопок" }` — новый атрибут со значением (атрибут создаётся по `title`, если не найден).

### Изображения товара

Изображения синхронизируются вместе с товаром через `POST /products/` и `PUT /products/{id}` — отдельного эндпоинта нет.

- Если файлов нет, тело отправляется как JSON:

```json
{
    "title": "Товар",
    "pictures": [
        { "id": 3, "position": 1, "is_main": true },
        { "id": 1, "position": 2, "is_main": false }
    ]
}
```

- Если есть новые файлы — `multipart/form-data`. Скалярные поля передаются как есть, массивы/объекты — JSON-строками, файлы — `pictures[i][file]`:

```
title=Товар
pictures[0][id]=3
pictures[0][position]=1
pictures[0][is_main]=1
pictures[1][file]=<binary>
pictures[1][position]=2
pictures[1][is_main]=0
```

> Для `PUT` с файлами используется `POST /products/{id}` с полем `_method=PUT` (Laravel не парсит multipart в PUT).

**Правила синхронизации:**

- запись с `id` — существующее изображение (обновляются `position` и `is_main`);
- запись с `file` — новое изображение: конвертируется в `webp`, сохраняется в `storage/app/public/products/{id}/`, для каждого размера из `ProductPicture::PREVIEW_SIZES` создаётся превью с префиксом (`preview-<name>.webp`);
- изображения, отсутствующие в списке, удаляются вместе с файлами;
- ровно одно изображение всегда помечается главным (`is_main`).

---

Поиск фото товара в Яндекс Картинках: `POST /products/search-yandex-images`, тело `{ title, sku? }`, ответ `{ data: { image_urls } }`.

## Настройки

Базовый путь: `/settings/` — сервис `SettingService`.

| Метод  | Путь               | Описание           | Ответ                        |
| ------ | ------------------ | ------------------ | ---------------------------- |
| GET    | `/settings/`       | Список настроек    | `SettingsIndexResponse`      |
| GET    | `/settings/groups` | Группы настроек    | `SettingGroupsIndexResponse` |
| GET    | `/settings/{id}`   | Настройка по ID    | `SettingsShowResponse`       |
| POST   | `/settings/`       | Создать настройку  | `SettingModel`               |
| PUT    | `/settings/{id}`   | Обновить настройку | `SettingModel`               |
| DELETE | `/settings/{id}`   | Удалить настройку  | —                            |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `group_id`, `alias`.
- **Группы:** `SettingGroupService` (`src/app/services/setting-group.service.ts`), базовый путь `/settings/groups` — только `index`.
- **`SettingService.findByAlias(alias)`** — обёртка над `index({ alias, per_page: 1 })`, возвращает `SettingModel | null` (используется для настройки `order-default-price-id`).

---

## Статусы

Базовый путь: `/statuses/` — сервис `StatusService`.

| Метод  | Путь             | Описание        | Ответ                    |
| ------ | ---------------- | --------------- | ------------------------ |
| GET    | `/statuses/`     | Список статусов | `StatusesIndexResponse`  |
| GET    | `/statuses/{id}` | Статус по ID    | `StatusesShowResponse`   |
| POST   | `/statuses/`     | Создать статус  | `StatusesCreateResponse` |
| PUT    | `/statuses/{id}` | Обновить статус | `StatusesUpdateResponse` |
| DELETE | `/statuses/{id}` | Удалить статус  | —                        |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.
- **Тело запроса:** `{ "title": "Новый", "position": 1 }`.

---

## Поступления

Базовый путь: `/receives/` — сервис `ReceiveService`.

| Метод  | Путь             | Описание             | Ответ                    |
| ------ | ---------------- | -------------------- | ------------------------ |
| GET    | `/receives/`     | Список поступлений   | `ReceivesIndexResponse`  |
| GET    | `/receives/{id}` | Поступление по ID    | `ReceivesShowResponse`   |
| POST   | `/receives/`     | Создать поступление  | `ReceivesCreateResponse` |
| PUT    | `/receives/{id}` | Обновить поступление | `ReceivesUpdateResponse` |
| DELETE | `/receives/{id}` | Удалить поступление  | —                        |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `store_id`, `supplier_id`, `user_id`, `date_from`, `date_to`.
- **Тело запроса:**

```json
{
    "store_id": 1,
    "supplier_id": 3,
    "comment": "Поставка",
    "payed": 1500,
    "products": [
        { "product_id": 1, "count": 10, "purchase_price": 250, "price_id": 2, "new_value": 1200 }
    ]
}
```

- `store_id` — склад, `supplier_id` — контрагент, `payed` — оплаченная сумма (целое число).
- `products[].count` — количество, `products[].purchase_price` — закупочная цена за единицу (целое число).
- `products[].price_id` — тип цены, `products[].new_value` — новая цена (необязательно).
- `old_value` не передаётся: сервер сам берёт текущую цену товара по `price_id`.
- При сохранении: цена товара по `price_id` обновляется на `new_value`, к остатку товара на складе `store_id` прибавляется `count`.
- При обновлении и удалении поступления изменения цены и остатка откатываются.
- Менеджер (`user_id`) проставляется автоматически из авторизованного пользователя.
- **Ответ:** `ReceiveModel` с `user`, `store`, `supplier`, `products`, `total_count`, `total_price`.

---

## Клиенты

`GET /accounts` принимает `is_blocked` (`0` или `1`) и `tags` (ID через запятую). Клиент подходит по тегам, если у него есть хотя бы один из выбранных тегов.

Базовый путь: `/accounts/` — сервис `AccountService`.

| Метод  | Путь             | Описание         | Ответ                   |
| ------ | ---------------- | ---------------- | ----------------------- |
| GET    | `/accounts/`     | Список клиентов  | `AccountsIndexResponse` |
| GET    | `/accounts/{id}` | Клиент по ID     | `AccountsShowResponse`  |
| POST   | `/accounts/`     | Создать клиента  | `AccountModel`          |
| PUT    | `/accounts/{id}` | Обновить клиента | `AccountModel`          |
| DELETE | `/accounts/{id}` | Удалить клиента  | —                       |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `is_blocked`.
- `query` — поиск по имени, email, телефону.
- `guid` генерируется на сервере (UUID), если не передан.
- `phone` передаётся числом (только цифры), на бэке хранится как `bigint`.

---

## Заказы

Базовый путь: `/orders/` — сервис `OrderService`.

| Метод | Путь           | Описание                     | Ответ                 |
| ----- | -------------- | ---------------------------- | --------------------- |
| GET   | `/orders/`     | Список заказов               | `OrdersIndexResponse` |
| GET   | `/orders/{id}` | Заказ с позициями            | `OrdersShowResponse`  |
| POST  | `/orders/`     | Создать заказ с позициями    | `OrdersShowResponse`  |
| PUT   | `/orders/{id}` | Обновить заказ и его позиции | `OrdersShowResponse`  |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `account_id`, `product_id`, `date_from`, `date_to`.
- `query` — поиск по номеру, контактным данным и ID.
- `date_from` / `date_to` — даты оформления (`YYYY-MM-DD`).
- **Тело запроса (create/update):**

```json
{
    "number": "ORD-20261106-0001",
    "account_id": 1,
    "status_id": 2,
    "contact_phone": 9998885566,
    "contact_email": "client@example.com",
    "contact_first_name": "Иван",
    "contact_last_name": "Иванов",
    "contact_middle_name": null,
    "comment": "Доставить до 18:00",
    "products": [{ "product_id": 10, "title": "Товар", "amount": 1500, "count": 2 }]
}
```

- `number` — уникальный; при обновлении проверяется с исключением текущего заказа.
- `contact_phone` — только цифры (число), на бэке `bigint`.
- `products[].total` не передаётся: сервер считает `amount * count`.
- При обновлении позиции пересоздаются полностью (старые удаляются).
- Если `account_id` не передан, но заполнен `contact_first_name`, клиент создаётся автоматически (или находится по `contact_phone` / `contact_email`) и привязывается к заказу.
- **Ответ:** `OrderModel` с `account`, `status`, `products`, `total_count`, `total_price`.

---

## Отчёты

Базовый путь: `/reports/` — сервис `ReportService`.

| Метод | Путь                       | Описание                              | Ответ  |
| ----- | -------------------------- | ------------------------------------- | ------ |
| GET   | `/reports/orders/export`   | Экспорт отчёта по продажам в XLSX     | `Blob` |
| GET   | `/reports/receives/export` | Экспорт отчёта по поступлениям в XLSX | `Blob` |

- **Query:** `date_from`, `date_to` (`YYYY-MM-DD`), `account_id`, `product_id`, `query`.
- **Ответ:** файл `orders-report-{Y-m-d_His}.xlsx`.
- **Колонки:** Дата, Время, Номер, Покупатель, Телефон, Email, Статус, Товаров, Сумма.
- На бэкенде — `ReportController::orders()` → `ExportOrdersReportAction` → `OrdersExport`
  (Laravel Excel). Требует `permission:orders`.
- Фронтенд скачивает файл через `responseType: 'blob'` и `URL.createObjectURL`.

### Отчёт по поступлениям

- **Query:** `date_from`, `date_to` (`YYYY-MM-DD`), `store_id`, `supplier_id`, `user_id`, `query`.
- **Ответ:** файл `receives-report-{Y-m-d_His}.xlsx`.
- **Колонки:** Дата, Время, Номер, Склад, Контрагент, Менеджер, Комментарий, Товаров, Сумма.
- На бэкенде — `ReportController::receives()` → `ExportReceivesReportAction` → `ReceivesExport`.
  Требует `permission:receives`.

---

## Контрагенты

Базовый путь: `/suppliers/` — сервис `SupplierService`.

| Метод  | Путь              | Описание             | Ответ                     |
| ------ | ----------------- | -------------------- | ------------------------- |
| GET    | `/suppliers/`     | Список контрагентов  | `SuppliersIndexResponse`  |
| GET    | `/suppliers/{id}` | Контрагент по ID     | `SuppliersShowResponse`   |
| POST   | `/suppliers/`     | Создать контрагента  | `SuppliersCreateResponse` |
| PUT    | `/suppliers/{id}` | Обновить контрагента | `SuppliersUpdateResponse` |
| DELETE | `/suppliers/{id}` | Удалить контрагента  | —                         |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.
- **Тело запроса:** `{ "title": "ООО Ромашка", "description": "Описание" }`.
- `title` — обязательное, `description` — необязательное (nullable).

---

## Магазины

Базовый путь: `/stores/` — сервис `StoreService`.

| Метод  | Путь           | Описание         | Ответ                 |
| ------ | -------------- | ---------------- | --------------------- |
| GET    | `/stores/`     | Список магазинов | `StoresIndexResponse` |
| GET    | `/stores/{id}` | Магазин по ID    | `StoresShowResponse`  |
| POST   | `/stores/`     | Создать магазин  | `StoreModel`          |
| PUT    | `/stores/{id}` | Обновить магазин | `StoreModel`          |
| DELETE | `/stores/{id}` | Удалить магазин  | —                     |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.

---

## Пользователи

Базовый путь: `/users/` — сервис `UserService`.

| Метод  | Путь          | Описание              | Ответ                |
| ------ | ------------- | --------------------- | -------------------- |
| GET    | `/users/`     | Список пользователей  | `UsersIndexResponse` |
| GET    | `/users/{id}` | Пользователь по ID    | `UsersShowResponse`  |
| POST   | `/users/`     | Создать пользователя  | `UserModel`          |
| PUT    | `/users/{id}` | Обновить пользователя | `UserModel`          |
| DELETE | `/users/{id}` | Удалить пользователя  | —                    |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.

---

## OpenRouter (AI)

Базовый путь: `/open-router/` — сервис `OpenRouterService`.

| Метод | Путь                       | Описание              | Ответ                |
| ----- | -------------------------- | --------------------- | -------------------- |
| POST  | `/open-router/formatting`  | Форматирование текста | `{ "data": string }` |
| POST  | `/open-router/refactoring` | Рефакторинг текста    | `{ "data": string }` |
| GET | `/open-router/info` | Проверка настроенного ключа и баланса | `{ data: OpenRouterInfo }` |
| POST | `/open-router/product-metadata` | Описание и характеристики по названию товара (`title`) | `{ data: { description, attributes } }` |
| POST | `/open-router/product-metadata/jobs` | Запуск фонового поиска по `title`. При `media: true` ищет только фотографии | HTTP 202 и `{ id }` |
| POST | `/open-router/product-metadata/photo` | Получить фото по HTTPS-ссылке `url` | Бинарное изображение |
| GET | `/open-router/product-metadata/jobs/{id}` | Состояние поиска | `{ status: "pending" }`, `{ status: "completed", data }` или `{ status: "failed", message }` |

- **Тело запроса:** `{ "text": "..." }`.

---

## Группы задач (колонки доски)

Базовый путь: `/task-groups/` — сервис `TaskGroupService`.

| Метод  | Путь                | Описание         | Ответ                      |
| ------ | ------------------- | ---------------- | -------------------------- |
| GET    | `/task-groups/`     | Список колонок   | `TaskGroupsIndexResponse`  |
| GET    | `/task-groups/{id}` | Колонка по ID    | `TaskGroupsShowResponse`   |
| POST   | `/task-groups/`     | Создать колонку  | `TaskGroupsCreateResponse` |
| PUT    | `/task-groups/{id}` | Обновить колонку | `TaskGroupsUpdateResponse` |
| DELETE | `/task-groups/{id}` | Удалить колонку  | —                          |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`.
- **Тело запроса:** `{ "title": "Новая колонка", "position": 1 }`.
- Удаление колонки каскадно удаляет её задачи.

---

## Задачи (доска)

Базовый путь: `/tasks/` — сервис `TaskService`.

| Метод  | Путь          | Описание        | Ответ                 |
| ------ | ------------- | --------------- | --------------------- |
| GET    | `/tasks/`     | Список задач    | `TasksIndexResponse`  |
| GET    | `/tasks/{id}` | Задача по ID    | `TasksShowResponse`   |
| POST   | `/tasks/`     | Создать задачу  | `TasksCreateResponse` |
| PUT    | `/tasks/{id}` | Обновить задачу | `TasksUpdateResponse` |
| DELETE | `/tasks/{id}` | Удалить задачу  | —                     |
| PATCH  | `/tasks/{id}/position` | Сохранить место карточки | — |

- **Query (index):** `page`, `per_page`, `query`, `sort`, `direction`, `group_id`, `assigned_to`, `root_only`.
- **Тело запроса:** `{ "group_id": 1, "title": "Задача", "description": "...", "assigned_to": 2, "start_at": "2026-01-01", "finish_at": "2026-01-10" }`.
- Доска запрашивает `sort=position&direction=desc` и передаёт `group_id` и `before_task_id` в `PATCH /tasks/{id}/position`. Значение `null` вставляет карточку в конец колонки.
- `created_by` проставляется на бэкенде из авторизованного пользователя.
- Удаление задачи — мягкое (`SoftDeletes`).

---

## Логи

Базовый путь: `/logs/` — сервис `LogService`.

| Метод | Путь         | Описание     | Ответ               |
| ----- | ------------ | ------------ | ------------------- |
| GET   | `/logs/`     | Список логов | `LogsIndexResponse` |
| GET   | `/logs/{id}` | Лог по ID    | `LogsShowResponse`  |

- **Query (index):** `page`, `per_page`, `sort`, `direction`, `event`, `model_type`, `user_id`.
- **Пример ответа `GET /logs/{id}`:**

```json
{
    "data": {
        "id": 1,
        "event": "updated",
        "model_type": "App\\Models\\Store",
        "model_id": 15,
        "user_id": 2,
        "old_values": { "title": "Старое название" },
        "new_values": { "title": "Новое название" },
        "created_at": "2026-10-27T12:30:00.000000Z",
        "user": { "id": 2, "name": "Иван", "email": "ivan@example.com" }
    }
}
```

- **Значения `event`:** `created`, `updated`, `deleted`, `restored`.

---

## Локальные ресурсы (не API)

- **Иконки:** `IconService` загружает SVG из `/assets/icons/{name}.svg` (не через API).

### Слайды

- CRUD: `/api/slides`, `/api/slides/{id}`.
- Список поддерживает поиск по названию и алиасу, фильтры `display` и `tags` (ID тегов слайдов через запятую, совпадение хотя бы с одним), сортировку и пагинацию.
- Создание и обновление с фото принимают `multipart/form-data`; обновление отправляется через `POST` с `_method=PUT`.
- При создании обязательны `picture`, `title` и уникальный `alias`. Остальные поля: `description`, `href`, `button`, `display`.

### Общие теги

Товары, страницы, слайды и клиенты выбирают теги через `/tags` с указанием `model_type` (`product`, `page`, `slide` или `account`). Ответ содержит автоматически заполненный `slug`. В запросах сохранения передаётся `tag_ids`. Для слайдов с multipart это JSON-массив в строковом поле.

### Подсказки для выбора товаров

GET /products/smart-search?smart_search=масло&per_page=5 ищет по словам в названии, артикуле и характеристиках. Параметр in_stock_only=1 ограничивает выборку положительной суммой остатков. Поддерживаются штатные фильтры, включая categories и page. На первой странице smart_search дополнительно возвращает suggestions с массивами taps (title, query, count), queries (строки) и categories (id, title, count). Общее число товаров находится в meta.total. Обычный query сохраняет прежнее поведение. Без аргумента smart_search маршрут позволяет выбрать товары категории без подсказок. Параметр include_default_price=1 доступен только на этом маршруте; обычный /products возвращает стандартный список.

### Проверка Telegram

`POST /api/settings/telegram/check` — без тела, с правом settings. Отправляет фиксированное тестовое сообщение по сохранённым параметрам; возвращает `{ message: string }` или понятную ошибку, без токена.

## Шаблоны

`GET /templates` возвращает список с пагинацией и поиском по названию или ключу. `GET /templates/{id}` возвращает один шаблон. `POST /templates` и `PUT /templates/{id}` принимают `title`, уникальный `key` и массив `content`, например `[{"key":"heading","value":"Заголовок"}]`. Удаление выполняется через `DELETE /templates/{id}`. В редакторе Dashboard каждый элемент массива контента представлен отдельной карточкой: ключ редактируется прямо в заголовке, значение в теле карточки, удаление справа от заголовка.

## API-ключи

Листинг `/api-keys` использует `GET /api-keys`, `GET /api-keys/methods` и CRUD `/api-keys/{id}`.
При создании `POST /api-keys` сервер возвращает `secret` один раз. Поля формы: `title`,
необязательная дата `expired_at` и `methods` со списком идентификаторов вида `POST /api/templates` из справочника. Все HTTP-методы доступны для выбора и сгруппированы по разделам, которые по умолчанию свёрнуты. `GET`, `HEAD`, `PUT` и `PATCH` назначаются отдельно.
API-ключ принадлежит приложению без привязки к пользователю. Флаг `full_access` скрывает список методов в редакторе и разрешает все маршруты, доступные приложениям. Профиль и операции, требующие сотрудника, по-прежнему используют пользовательскую сессию.
В запросах интеграции ключ передаётся в заголовке `Authorization: Bearer <secret>`.

### Журнал: API-ключи

- `GET /logs` принимает `api_key_id` совместно с фильтрами события и пользователя.
- `GET /logs/api-keys` отдаёт варианты фильтра по существующим ключам и ID удалённых ключей из журнала, только ID и название. В таблице и деталях показан токен отдельно от автора; для удалённого ключа отображается ID.
