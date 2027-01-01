import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { PopupService } from '../../services/popup.service';
import { IconService } from '../../services/icon.service';
import { PagesListingComponent } from '../../modules/pages/pages-listing/pages-listing';
import { SlidesListingComponent } from '../../modules/slides/slides-listing/slides-listing';
import { TagFiltersComponent } from './tag-filters';

describe('Content listings tag filtering', () => {
    afterEach(() => vi.unstubAllGlobals());

    for (const [component, modelType, endpoint] of [
        [PagesListingComponent, 'page', '/pages/'],
        [SlidesListingComponent, 'slide', '/slides/'],
    ] as const) {
        it(`applies and clears tags in the ${modelType} list API requests`, async () => {
            vi.stubGlobal('localStorage', {
                getItem: vi.fn(() => null),
                setItem: vi.fn(),
                removeItem: vi.fn(),
            });
            const open = vi
                .fn()
                .mockResolvedValueOnce([7, 9])
                .mockResolvedValueOnce(undefined)
                .mockResolvedValueOnce([]);
            TestBed.configureTestingModule({
                providers: [
                    provideHttpClient(),
                    provideHttpClientTesting(),
                    { provide: PopupService, useValue: { open } },
                    { provide: IconService, useValue: { getContent: async () => '' } },
                ],
            });
            const fixture = TestBed.createComponent<PagesListingComponent | SlidesListingComponent>(
                component,
            );
            const http = TestBed.inject(HttpTestingController);
            const meta = {
                total: 0,
                current_page: 1,
                per_page: 50,
                last_page: 1,
                from: 0,
                to: 0,
                links: [],
            };
            const flushList = (tags: string | null, page: string, search: string | null = null) => {
                const req = http.expectOne((request) => request.url.endsWith(endpoint));
                expect(req.request.params.get('tags')).toBe(tags);
                expect(req.request.params.get('page')).toBe(page);
                expect(req.request.params.get('query')).toBe(search);
                req.flush({ data: [], meta });
            };
            fixture.detectChanges();
            flushList(null, '1');
            await fixture.whenStable();
            fixture.componentInstance.onSearch('Promo');
            flushList(null, '1', 'Promo');
            await fixture.whenStable();
            fixture.componentInstance.onPageChange(2);
            flushList(null, '2', 'Promo');
            await fixture.whenStable();
            fixture.detectChanges();
            const host: HTMLElement = fixture.nativeElement;
            const button = host.querySelector<HTMLButtonElement>('.filter-toggle')!;
            button.click();
            await Promise.resolve();
            expect(open).toHaveBeenLastCalledWith(
                'Фильтры',
                TagFiltersComponent,
                { modelType, selectedTags: [] },
                'filters-dialog',
            );
            flushList('7,9', '1', 'Promo');
            await fixture.whenStable();
            fixture.detectChanges();
            expect(button.querySelector('.filter-count')?.textContent?.trim()).toBe('2');
            button.click();
            await fixture.whenStable();
            http.expectNone((request) => request.url.endsWith(endpoint));
            fixture.detectChanges();
            expect(button.querySelector('.filter-count')?.textContent?.trim()).toBe('2');
            button.click();
            await Promise.resolve();
            flushList(null, '1', 'Promo');
            await fixture.whenStable();
            fixture.detectChanges();
            expect(button.querySelector('.filter-count')).toBeNull();
            http.verify();
        });
    }
});
