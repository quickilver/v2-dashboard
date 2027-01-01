# Стандарт фильтров списков (Angular Dashboard)

Используй этот шаблон во всех новых и изменяемых фильтрах модулей. Эталон для одних тегов — страницы и слайды, для нескольких групп — клиенты. Отчёты и специальные панели могут иметь собственную раскладку, если это нужно по задаче, но используют общий визуальный стиль.

## 1. Размещение и переиспользование

- Кнопка «Фильтры» находится внутри `app-listing` в слоте `filter-actions`, рядом с поиском.
- Открывай через `PopupService.open<T>(title, component, inputs, 'filters-dialog')`. Класс `filters-dialog` отключает обычную шапку попапа: компонент предоставляет свою шапку и подвал.
- Для одного фильтра по тегам переиспользуй [TagFiltersComponent](../src/app/components/tag-filters/tag-filters.ts) с `modelType` и `selectedTags`. Для нескольких групп создай компонент в `src/app/modules/<module>/<module>-filters/` и отдельный typed-интерфейс `<module>-filters.model.ts`, как в [AccountsFiltersComponent](../src/app/modules/accounts/accounts-filters/accounts-filters.ts).
- Сворачиваемые секции — общий [FilterGroupComponent](../src/app/components/filter-group/filter-group.ts) (`app-filter-group`, `title`, `count`, опционально `showZero`); по умолчанию свёрнуты.
- Справочники загружай существующими сервисами. Для тегов `TagService.listAll(modelType)` получает все страницы нужного типа (`page`, `slide`, `account`, `product`). Укажи тип явно, не смешивай теги разных моделей.

## 2. Кнопка и счётчик

```html
<app-listing ...>
    <button
        filter-actions
        type="button"
        class="filter-toggle"
        [class.is-active]="filterCount() > 0"
        aria-haspopup="dialog"
        [attr.aria-expanded]="filtersOpen()"
        (click)="openFilters()"
    >
        <app-icon name="material/tune" [size]="14" aria-hidden="true" />
        Фильтры
        @if (filterCount()) {
            <span class="filter-count">{{ filterCount() }}</span>
        }
    </button>
</app-listing>
```

Считай выбранные значения, а не количество открытых групп. Например, три тега и один статус = 4; нулевой/false статус тоже считается выбранным, `null` — «все». Счётчик на кнопке отражает применённые значения, в попапе и его группах — черновик. При нуле счётчик скрывается (кроме явно нужного `showZero`).

## 3. Единая вёрстка попапа

Все стили уже находятся в [src/styles/_popup-filters.scss](../src/styles/_popup-filters.scss). Не копируй SCSS в модули, не придумывай новые кнопки, бейджи, размеры или тени; изменение общего оформления делай в этом файле. Переменные — из `_variables.scss`, включая `$primary-color`. Ширина стандартного попапа 448px, прокручивается только тело.

```html
<header class="filters-header">
    <h2>
        <app-icon name="material/tune" [size]="18" aria-hidden="true" />
        Фильтры
        @if (activeCount()) {
            <span class="filters-count">{{ activeCount() }}</span>
        }
    </h2>
    <div class="filters-header-actions">
        <button type="button" class="filters-reset" (click)="reset()">Сбросить</button>
        <button type="button" class="filters-close" aria-label="Закрыть" (click)="cancel()">
            <app-icon name="material/close" [size]="15" aria-hidden="true" />
        </button>
    </div>
</header>
<div class="filters-body">
    <app-filter-group title="Теги" [count]="filters().tags.length">
        <div class="filters-options">
            @for (tag of tags(); track tag.id) {
                <label class="filters-option">
                    <input
                        #checkbox
                        type="checkbox"
                        [checked]="filters().tags.includes(tag.id)"
                        (change)="toggleTag(tag.id, checkbox.checked)"
                    />
                    {{ tag.title }}
                </label>
            } @empty {
                <div class="filters-empty">Нет тегов</div>
            }
        </div>
    </app-filter-group>
</div>
<footer class="filters-footer">
    <button type="button" class="filters-cancel" (click)="cancel()">Отмена</button>
    <button type="button" class="primary" (click)="apply()">Применить</button>
</footer>
```

Это сокращённая иллюстрация структуры: добавь состояния загрузки, ошибки с возможностью повторить запрос и пустого справочника, как в TagFiltersComponent. Для селектов/дат используй существующие поля; для поиска внутри группы — `filters-search` и `filters-input`. `filters-option` — label с checkbox. Не добавляй локальные стили ради визуального выравнивания счётчика: общий `filter-count` / `filters-count` уже центрирован и не сжимается.

## 4. Состояние и поведение

- Листинг хранит применённые значения в `signal<T>`, счётчик — в `computed`. Попап принимает `model.required<T>()` и редактирует черновик. Используй `set/update` с новыми объектами/массивами, никогда не мутируй входной объект через push/splice.
- Применить: `popupService.resolve(черновик)`; листинг сохраняет результат, сбрасывает номер страницы на 1, обновляет список один раз. Пустой массив — корректный результат.
- Сбросить: очистить черновик до нейтрального состояния (например, `{ blocked: null, tags: [] }`), не делать запрос списка до «Применить».
- Отмена, крестик и Escape: `resolve()` без результата; применённые значения, страница и запрос списка не меняются. Клик по подложке не должен применять фильтры.
- При повторном открытии показывать ранее применённые значения. Поиск, сортировка, размер страницы и переход по страницам должны сохранять активные фильтры. Не фильтруй только видимые строки локально.
- Защищайся от повторного открытия попапа и от устаревших ответов параллельных запросов (latestLoadId, как в PagesListingComponent).

Пример для списка страниц:

```ts
readonly selectedTags = signal<number[]>([]);
protected readonly filtersOpen = signal<boolean>(false);
protected readonly filterCount = computed<number>(() => this.selectedTags().length);

protected async openFilters(): Promise<void> {
    if (this.filtersOpen()) return;
    this.filtersOpen.set(true);
    try {
        const tags: number[] | undefined = await this.popupService.open<number[]>(
            'Фильтры',
            TagFiltersComponent,
            { modelType: 'page', selectedTags: this.selectedTags() },
            'filters-dialog',
        );
        if (tags === undefined) return;
        this.selectedTags.set(tags);
        this.page.set(1);
        void this.loadPages();
    } finally {
        this.filtersOpen.set(false);
    }
}
```

## 5. Связь с API

1. Добавь свойство в `src/app/models/params/<entity>-index.params.ts` (например, `tags?: number[]`).
2. Передавай значения в `service.index(params)` вместе с query/page/per_page/sort/direction.
3. В сервисе сериализуй только применённые ограничения через `HttpParams` (immutable):

```ts
if (params.tags?.length) httpParams = httpParams.set('tags', params.tags.join(','));
if (params.is_blocked !== null && params.is_blocked !== undefined) {
    httpParams = httpParams.set('is_blocked', params.is_blocked ? 1 : 0);
}
```

Пример с тегами: `GET /api/pages?tags=1,2&query=Promo&page=1&per_page=50`. ID внутри одной группы тегов объединены OR, разные группы и поиск — AND. Остальные фильтры согласовывай с API, в том числе формат дат и семантику нескольких значений. Не отправляй пустой массив, строки "null"/"undefined" или необработанные значения. Авторизацию оставь общему HTTP-интерцептору.

## 6. Чек-лист

- Одна общая кнопка, группа и стандартный попап; нет локальной копии стилей.
- Счётчики правильные для 0, 1 и нескольких значений; выравнивание сохраняется и при двузначном числе, группы раскрываются независимо.
- Применение, отмена/крестик/Escape, сброс с последующим применением, повторное открытие, загрузка/ошибка/пусто, клавиатура и узкий экран.
- Проверены реальные query-параметры, сохранение поиска/сортировки, переход на первую страницу и корректный `meta.total`; серверная фильтрация.
- Тесты Vitest: [tag-filters.spec.ts](../src/app/components/tag-filters/tag-filters.spec.ts), [content-listings.spec.ts](../src/app/components/tag-filters/content-listings.spec.ts). Проверить также Prettier и `npm run build` после изменения кода.
- Обнови `docs/api.md` и документацию модуля; согласуй с `v2-api/docs/filters.md`.
