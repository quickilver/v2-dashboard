import type { ProviderToken, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesEditorComponent } from '../modules/categories/categories-editor/categories-editor';
import { ProductsEditorComponent } from '../modules/products/products-editor/products-editor';
import { OurWorksEditorComponent } from '../modules/our-works/our-works-editor/our-works-editor';
import { InstallationComplexesEditorComponent } from '../modules/installation-complexes/installation-complexes-editor/installation-complexes-editor';
import { CategoriesService } from '../../services/categories.service';
import { ProductService } from '../../services/product.service';
import { OurWorkService } from '../../services/our-work.service';
import { InstallationComplexService } from '../../services/installation-complex.service';
import { PriceService } from '../../services/price.service';
import { StoreService } from '../../services/store.service';
import { OpenRouterService } from '../../services/open-router.service';
import { PopupService } from '../../services/popup.service';
import { NotificationService } from '../../services/notification.service';
import { ConfirmService } from '../../services/confirm.service';
import { environment } from '../../../environments/environment';

const SEO = { seo_title: 'Original title', seo_description: 'Original description', seo_keywords: 'keywords' };

async function checkEditor<T>(
    component: Type<T>,
    service: ProviderToken<unknown>,
    record: Record<string, unknown>,
    select: (editor: T) => void,
    save: (editor: T) => Promise<void>,
): Promise<void> {
    const data = { id: 11, ...record, ...SEO };
    const update = vi.fn().mockResolvedValue({ data });
    const listing = { index: vi.fn().mockResolvedValue({ data: [] }) };
    TestBed.configureTestingModule({
        providers: [
            { provide: service, useValue: { show: vi.fn().mockResolvedValue({ data }), update } },
            { provide: PopupService, useValue: { resolve: vi.fn() } },
            { provide: NotificationService, useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() } },
            { provide: PriceService, useValue: listing },
            { provide: StoreService, useValue: listing },
            { provide: OpenRouterService, useValue: {} },
            { provide: ConfirmService, useValue: { confirm: vi.fn() } },
        ],
    });
    const fixture = TestBed.createComponent(component);
    fixture.componentRef.setInput('id', 11);
    select(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('app-seo-fields input'));
    expect(inputs.map((input) => input.value)).toEqual([
        SEO.seo_title, SEO.seo_description, SEO.seo_keywords,
    ]);
    inputs[0].value = ' New title ';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '';
    inputs[1].dispatchEvent(new Event('input'));
    await save(fixture.componentInstance);
    expect(update).toHaveBeenCalledOnce();
    expect(update.mock.calls[0][0]).toBe(11);
    expect(update.mock.calls[0][1]).toEqual(expect.objectContaining({
        seo_title: 'New title', seo_description: null, seo_keywords: 'keywords',
    }));
}

describe('SEO editors', () => {
    it('loads and saves category SEO', async () => {
        await checkEditor(CategoriesEditorComponent, CategoriesService, {
            title: 'Category', alias: 'category', guid: null, display: true, position: 0,
            parent_id: null, ancestors: [],
        }, e => e.changeTab('seo'), e => e.onSave());
    });

    it('loads and saves product SEO', async () => {
        await checkEditor(ProductsEditorComponent, ProductService, {
            title: 'Product', sku: 'A1', description: null, categories: [], prices: [], stores: [],
            attribute: [], pictures: [], tags: [],
        }, e => e.changeTab('seo'), e => e.onSave());
    });

    it('saves SEO-only changes to an existing work', async () => {
        await checkEditor(OurWorksEditorComponent, OurWorkService, {
            name: 'Work', car: 'Car', description: null, photos: [],
        }, e => e.activeTab.set('seo'), e => e.save(new Event('submit')));
    });

    it('loads and saves SEO on an installation complex', async () => {
        await checkEditor(InstallationComplexesEditorComponent, InstallationComplexService, {
            name: 'Complex', description: null, position: 0, prices: [],
        }, e => e.activeTab.set('seo'), e => e.save(new Event('submit')));
    });

    it('sends explicit empty SEO fields when uploading product images', async () => {
        TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
        const service = TestBed.inject(ProductService);
        const http = TestBed.inject(HttpTestingController);
        const promise = service.update(42, {
            seo_title: null, seo_description: 'Description', seo_keywords: null,
        }, [{ id: null, file: new File(['image'], 'photo.png', { type: 'image/png' }),
            previewUrl: '', is_main: true, position: 1 }]);
        const request = http.expectOne(environment.apiUrl + '/products/42');
        expect(request.request.method).toBe('POST');
        const body: FormData = request.request.body;
        expect(body.get('_method')).toBe('PUT');
        expect(body.get('seo_title')).toBe('');
        expect(body.get('seo_description')).toBe('Description');
        expect(body.get('seo_keywords')).toBe('');
        request.flush({ data: {} });
        await promise;
        http.verify();
    });
});
