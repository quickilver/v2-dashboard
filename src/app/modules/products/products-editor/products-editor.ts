import type { TagModel } from '../../../models/tag.model';
import { TagsFieldComponent } from '../../../components/fields/tags-field/tags-field';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    input,
    model,
    signal,
    OnInit,
    viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../components/icon/icon';
import type { Category } from '../../../models/category.model';
import { InputFieldComponent } from '../../../components/fields/input-field/input-field';
import { CounterFieldComponent } from '../../../components/fields/counter-field/counter-field';
import { WyswigFieldComponent } from '../../../components/fields/wyswig-field/wyswig-field';
import { CategoriesTreeComponent } from '../../../components/categories-tree/categories-tree';
import { ProductsEditorAttributesComponent } from '../products-editor-attributes/products-editor-attributes';
import { ProductsEditorMediaComponent } from '../products-editor-media/products-editor-media';
import { ProductsMetadataPopupComponent } from '../products-metadata-popup/products-metadata-popup';
import type { GeneratedProductMetadata } from '../../../models/products/generated-product-metadata.model';
import { OpenRouterService } from '../../../services/open-router.service';
import { ProductService } from '../../../services/product.service';
import { PriceService } from '../../../services/price.service';
import { StoreService } from '../../../services/store.service';
import { PopupService } from '../../../services/popup.service';
import { NotificationService } from '../../../services/notification.service';
import { PriceModel } from '../../../models/price.model';
import { StoreModel } from '../../../models/store.model';
import { ProductAttribute } from '../../../models/products/product-attribute.model';
import { ProductAttributeValueRequest } from '../../../models/products/product-attribute-value-request.model';
import { ProductPriceRequest } from '../../../models/products/product-price-request.model';
import { ProductStoreRequest } from '../../../models/products/product-store-request.model';
import { ProductCreateRequest } from '../../../models/products/product-create-request.model';
import { ProductPictureItem } from '../../../models/products/product-picture-item.model';
import { ProductPictureModel } from '../../../models/products/product-picture.model';
import { SkeletonComponent } from '../../../components/skeleton/skeleton';

@Component({
    selector: 'app-products-editor',
    standalone: true,
    imports: [
        FormsModule,
        TagsFieldComponent,
        InputFieldComponent,
        IconComponent,
        CounterFieldComponent,
        WyswigFieldComponent,
        CategoriesTreeComponent,
        ProductsEditorAttributesComponent,
        ProductsEditorMediaComponent,
        SkeletonComponent,
    ],
    templateUrl: './products-editor.html',
    styleUrl: './products-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsEditorComponent implements OnInit {
    private readonly destroyRef = inject(DestroyRef);
    private readonly openRouter = inject(OpenRouterService);
    readonly tags = signal<TagModel[]>([]);
    readonly savingTag = signal<boolean>(false);

    private readonly productService = inject(ProductService);
    private readonly priceService = inject(PriceService);
    private readonly storeService = inject(StoreService);
    private readonly popupService = inject(PopupService);
    readonly searchingMedia = signal<boolean>(false);
    readonly generatingDescription = signal<boolean>(false);

    private readonly notificationService = inject(NotificationService);

    id = input<number | null>(null);
    duplicateFromId = input<number | null>(null);

    isEditMode = signal<boolean>(false);
    loading = signal<boolean>(false);
    saving = signal<boolean>(false);
    tab = signal<string>('info');

    title = model<string>('');
    seoTitle = model<string>('');
    seoDescription = model<string>('');
    seoKeywords = model<string>('');
    protected readonly alias = signal<string>('');
    protected readonly loadFailed = signal<boolean>(false);
    display = model<boolean>(false);
    sku = model<string>('');
    description = model<string>('');
    categories = model<number | number[] | null>(null);

    protected readonly categoryTree = viewChild<CategoriesTreeComponent>('categoryTreeRef');
    protected readonly categoryQuery = signal<string>('');
    private readonly knownCategories = signal<Record<number, Category>>({});
    protected readonly selectedCategories = computed<Category[]>(() =>
        this.getCategoryIds()
            .map((id) => this.knownCategories()[id])
            .filter((category) => category !== undefined),
    );
    protected readonly canSave = computed<boolean>(
        () =>
            Boolean(this.title().trim() && this.sku().trim()) &&
            !this.loading() &&
            !this.loadFailed() &&
            !this.saving() &&
            !this.generatingDescription() &&
            !this.searchingMedia() &&
            !this.savingTag(),
    );

    prices = signal<PriceModel[]>([]);
    attributes = signal<ProductAttribute[]>([]);
    stores = signal<StoreModel[]>([]);
    pictures = signal<ProductPictureItem[]>([]);

    priceAmounts = signal<Record<number, number | undefined>>({});
    storeCounts = signal<Record<number, number | undefined>>({});

    pricesCount = computed<number>(() => {
        const amounts = this.priceAmounts();
        return this.prices().filter((price) => {
            const amount = amounts[price.id];
            return amount !== undefined && amount > 0;
        }).length;
    });

    storesTotal = computed<number>(() => {
        const counts = this.storeCounts();
        return this.stores().reduce((total, store) => total + (counts[store.id] ?? 0), 0);
    });

    hasDescription = computed<boolean>(() => {
        const description: string = this.description();
        const text: string = description
            .replace(/<[^>]*>/g, '')
            .replace(/&(?:nbsp|#160|#x0*a0);|\u200b/gi, '')
            .trim();

        return text.length > 0 || /<(?:img|video|audio|iframe)\b/i.test(description);
    });

    attributesCount = computed<number>(() => this.attributes().length);

    picturesCount = computed<number>(() => this.pictures().length);

    categoriesCount = computed<number>(() => this.getCategoryIds().length);

    ngOnInit(): void {
        const productId: number | null = this.id() ?? this.duplicateFromId();
        if (productId !== null) {
            this.isEditMode.set(this.id() !== null);
            this.loadProduct(productId);
        }

        this.loadPrices();
        this.loadStores();
    }

    private async loadProduct(id: number): Promise<void> {
        this.loading.set(true);
        this.loadFailed.set(false);
        try {
            const response = await this.productService.show(id);
            const product = response.data;
            this.title.set(product.title);
            this.seoTitle.set(product.seo_title ?? '');
            this.seoDescription.set(product.seo_description ?? '');
            this.seoKeywords.set(product.seo_keywords ?? '');
            this.display.set(product.display);
            this.alias.set(this.isEditMode() ? (product.alias ?? '') : '');
            this.sku.set(this.isEditMode() ? product.sku : '');
            this.description.set(product.description ?? '');

            const categories: Category[] = product.categories ?? [];
            this.knownCategories.set(
                Object.fromEntries(categories.map((category) => [category.id, category])),
            );
            this.categories.set(categories.map((category) => category.id));

            const priceAmounts: Record<number, number | undefined> = {};
            for (const price of product.prices) {
                priceAmounts[price.id] = price.amount;
            }
            this.priceAmounts.set(priceAmounts);

            const storeCounts: Record<number, number | undefined> = {};
            if (this.isEditMode()) {
                for (const store of product.stores) {
                    storeCounts[store.id] = store.count;
                }
                this.pictures.set(this.mapPictures(product.pictures ?? []));
            }

            this.attributes.set(product.attribute ?? []);
            this.tags.set(product.tags ?? []);
            this.storeCounts.set(storeCounts);
        } catch (err) {
            this.loadFailed.set(true);
            this.notificationService.error('Не удалось загрузить данные товара');
        } finally {
            this.loading.set(false);
        }
    }

    private async loadPrices(): Promise<void> {
        try {
            const response = await this.priceService.index({ per_page: 100 });
            this.prices.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить типы цен');
        }
    }

    private async loadStores(): Promise<void> {
        try {
            const response = await this.storeService.index({ per_page: 100 });
            this.stores.set(response.data);
        } catch {
            this.notificationService.error('Не удалось загрузить склады');
        }
    }

    async fillDescription(): Promise<void> {
        const title: string = this.title().trim();
        if (!title || this.generatingDescription()) return;

        const previousDescription: string = this.description();
        this.generatingDescription.set(true);
        try {
            const result: GeneratedProductMetadata | undefined =
                await this.popupService.open<GeneratedProductMetadata>(
                    'Заполнить описание',
                    ProductsMetadataPopupComponent,
                    { title, replaceDescription: previousDescription.trim() !== '' },
                );
            if (!result) return;

            if (this.title().trim() !== title || this.description() !== previousDescription) {
                this.notificationService.info(
                    'Название или описание изменилось. Запустите заполнение снова.',
                );
                return;
            }

            const paragraph: HTMLDivElement = document.createElement('div');
            paragraph.textContent = result.description;
            this.description.set(paragraph.innerHTML.replace(/\r?\n/g, '<br>'));

            const attributes: ProductAttribute[] = [...this.attributes()];
            const attributeKey = (name: string): string =>
                name.trim().replace(/\s+/g, ' ').toLowerCase().replaceAll('ё', 'е');
            const knownTitles = new Set<string>(
                attributes.map((attribute) => attributeKey(attribute.title)),
            );
            const knownIds = new Set<number>(attributes.map((attribute) => attribute.id));
            let position: number = Math.max(
                0,
                ...attributes.map((attribute) => attribute.position),
            );
            for (const attribute of result.attributes) {
                const id: number = attribute.attribute_id ?? 0;
                const name: string = attribute.title.trim();
                const value: string = attribute.value.trim();
                const key: string = attributeKey(name);
                if (!name || !value || knownTitles.has(key) || (id > 0 && knownIds.has(id))) {
                    continue;
                }

                knownTitles.add(key);
                if (id > 0) knownIds.add(id);
                attributes.push({ id, value_id: 0, title: name, value, position: ++position });
            }
            this.attributes.set(attributes);
            this.changeTab('description');
            this.notificationService.success('Описание и характеристики добавлены в форму');
        } finally {
            this.generatingDescription.set(false);
        }
    }

    async findMedia(yandex: boolean = false): Promise<void> {
        const title: string = this.title().trim();
        if (!title || this.searchingMedia()) return;

        const sku: string = this.sku().trim();
        this.searchingMedia.set(true);
        try {
            const result: GeneratedProductMetadata | undefined =
                await this.popupService.open<GeneratedProductMetadata>(
                    yandex ? 'Яндекс Картинки' : 'Поиск фотографий товара',
                    ProductsMetadataPopupComponent,
                    { title, sku, media: true, yandex },
                );
            if (!result?.image_urls?.length) return;

            if (this.title().trim() !== title || (yandex && this.sku().trim() !== sku)) {
                this.notificationService.info(
                    'Данные товара изменились. Запустите поиск фото снова.',
                );
                return;
            }

            await this.addSuggestedPictures(result.image_urls);
        } finally {
            this.searchingMedia.set(false);
        }
    }

    private async addSuggestedPictures(urls: string[]): Promise<void> {
        const extensions: Readonly<Record<string, string>> = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/gif': 'gif',
            'image/webp': 'webp',
            'image/bmp': 'bmp',
            'image/x-ms-bmp': 'bmp',
        };
        const existingUrls: Set<string | undefined> = new Set(
            this.pictures().map((picture) => picture.sourceUrl),
        );
        const pendingUrls: string[] = [...new Set(urls)].filter((url) => !existingUrls.has(url));
        const downloads: PromiseSettledResult<{ file: File; sourceUrl: string }>[] =
            await Promise.allSettled(
                pendingUrls.map(async (url: string, index: number) => {
                    const blob: Blob = await this.openRouter.productPhoto(url);
                    const extension: string | undefined = Object.hasOwn(extensions, blob.type)
                        ? extensions[blob.type]
                        : undefined;
                    if (!extension || !blob.size) throw new Error('Недоступное изображение');

                    return {
                        file: new File([blob], `product-photo-${index + 1}.${extension}`, {
                            type: blob.type,
                        }),
                        sourceUrl: url,
                    };
                }),
            );
        if (this.destroyRef.destroyed) return;

        const photos: { file: File; sourceUrl: string }[] = downloads.flatMap((download) =>
            download.status === 'fulfilled' ? [download.value] : [],
        );

        if (photos.length) {
            this.pictures.update((pictures) => {
                const hasMain: boolean = pictures.some((picture) => picture.is_main);
                return [
                    ...pictures,
                    ...photos.map(
                        ({ file, sourceUrl }, index: number): ProductPictureItem => ({
                            id: null,
                            file,
                            sourceUrl,
                            previewUrl: URL.createObjectURL(file),
                            is_main: !hasMain && index === 0,
                            position: pictures.length + index + 1,
                        }),
                    ),
                ];
            });
            this.changeTab('media');
        }

        const failedCount: number = downloads.length - photos.length;
        if (failedCount) {
            this.notificationService.warning(
                `Не удалось добавить фото: ${failedCount}`,
                'Проверьте, что ссылки ведут напрямую на доступные изображения размером до 8 МБ.',
            );
        }
    }

    protected retryLoad(): void {
        const id: number | null = this.id() ?? this.duplicateFromId();
        if (id !== null) void this.loadProduct(id);
    }

    protected generateSku(): void {
        const bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(6));
        this.sku.set(
            'SKU-' +
                Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
                    .join('')
                    .toUpperCase(),
        );
    }

    protected searchCategories(value: string): void {
        this.categoryQuery.set(value.trim());
    }

    protected rememberCategory(category: Category): void {
        this.knownCategories.update((items) => ({ ...items, [category.id]: category }));
    }

    protected removeCategory(id: number): void {
        this.categories.set(this.getCategoryIds().filter((selectedId) => selectedId !== id));
    }

    async onSave(): Promise<void> {
        if (!this.canSave()) return;

        this.saving.set(true);

        try {
            const categoryIds: number[] = this.getCategoryIds();

            const prices: ProductPriceRequest[] = this.prices()
                .filter((price) => {
                    const amount = this.priceAmounts()[price.id];
                    return amount !== undefined && amount > 0;
                })
                .map((price) => ({
                    id: price.id,
                    amount: this.priceAmounts()[price.id] ?? 0,
                }));

            const stores: ProductStoreRequest[] = this.stores()
                .filter((store) => {
                    const count = this.storeCounts()[store.id];
                    return count !== undefined && count >= 0;
                })
                .map((store) => ({
                    id: store.id,
                    count: this.storeCounts()[store.id] ?? 0,
                }));

            const attributeValues: ProductAttributeValueRequest[] = this.attributes()
                .filter((attribute) => attribute.value.trim().length > 0)
                .map((attribute) => {
                    if (attribute.value_id > 0) {
                        return {
                            id: attribute.value_id,
                            position: attribute.position,
                        };
                    }

                    if (attribute.id > 0) {
                        return {
                            attribute_id: attribute.id,
                            value: attribute.value.trim(),
                            position: attribute.position,
                        };
                    }

                    return {
                        attribute_title: attribute.title.trim(),
                        value: attribute.value.trim(),
                        position: attribute.position,
                    };
                });

            const data: ProductCreateRequest = {
                title: this.title().trim(),
                seo_title: this.seoTitle().trim() || null,
                seo_description: this.seoDescription().trim() || null,
                seo_keywords: this.seoKeywords().trim() || null,
                alias: this.alias().trim(),
                display: this.display(),
                sku: this.sku().trim(),
                description: this.description() || null,
                categories: categoryIds,
                tag_ids: this.tags().map((tag) => tag.id),
                attribute_values: attributeValues,
                prices,
                stores,
            };

            if (this.isEditMode()) {
                await this.productService.update(this.id()!, data, this.buildPicturesPayload());
            } else {
                await this.productService.create(data, this.buildPicturesPayload());
            }

            this.notificationService.success('Товар успешно сохранён');
            this.popupService.resolve();
        } catch (response: any) {
            this.notificationService.error(
                response.error?.message ?? 'Ошибка при сохранении товара',
            );
        } finally {
            this.saving.set(false);
        }
    }

    /**
     * Преобразует сохранённые изображения товара в элементы редактора.
     */
    private mapPictures(pictures: ProductPictureModel[]): ProductPictureItem[] {
        return [...pictures]
            .sort((a, b) => a.position - b.position)
            .map((picture) => ({
                id: picture.id,
                file: null,
                previewUrl: picture.preview_url ?? picture.url ?? '',
                is_main: picture.is_main,
                position: picture.position,
            }));
    }

    /**
     * Формирует список изображений для отправки вместе с товаром.
     */
    private buildPicturesPayload(): ProductPictureItem[] {
        return this.pictures().map((picture, index) => ({
            ...picture,
            position: index + 1,
        }));
    }

    private getCategoryIds(): number[] {
        const value = this.categories();
        if (value === null || value === undefined) {
            return [];
        }
        if (Array.isArray(value)) {
            return value;
        }
        return [value];
    }

    onCancel(): void {
        this.popupService.resolve();
    }

    isActiveTab(tab: string): boolean {
        return this.tab() === tab;
    }

    changeTab(tab: string): void {
        this.tab.set(tab);
    }

    onPriceAmountChange(priceId: number, event: Event): void {
        const input = event.target as HTMLInputElement;
        const amounts = { ...this.priceAmounts() };
        amounts[priceId] = parseFloat(input.value) || 0;
        this.priceAmounts.set(amounts);
    }

    onStoreCountChange(storeId: number, count: number): void {
        const counts = { ...this.storeCounts() };
        counts[storeId] = count;
        this.storeCounts.set(counts);
    }
}
