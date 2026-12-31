import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { MetaModel } from '../../models/meta.model';
import { IconService } from '../../services/icon.service';
import { ListingComponent } from './listing';

describe('Listing pagination', () => {
    it('shows page size for non-empty results and pagination only for multiple pages', () => {
        TestBed.configureTestingModule({
            providers: [{ provide: IconService, useValue: { getContent: async () => '' } }],
        });

        const fixture = TestBed.createComponent(ListingComponent);
        const host: HTMLElement = fixture.nativeElement;
        const pageChanged = vi.fn();
        const pageSizeChanged = vi.fn();
        fixture.componentInstance.pageChange.subscribe(pageChanged);
        fixture.componentInstance.pageSizeChange.subscribe(pageSizeChanged);
        fixture.componentRef.setInput('columns', [{ key: 'id', title: 'ID' }]);
        const meta: MetaModel = {
            current_page: 1,
            from: 1,
            last_page: 1,
            per_page: 20,
            to: 1,
            total: 0,
            links: [],
        };

        fixture.componentRef.setInput('meta', meta);
        fixture.detectChanges();
        expect(host.querySelector('.pagination')).toBeNull();

        fixture.componentRef.setInput('data', [{ id: 1 }]);
        fixture.componentRef.setInput('pageSize', 50);
        fixture.componentRef.setInput('meta', { ...meta, total: 1 });
        fixture.detectChanges();
        const pageSize: HTMLSelectElement = host.querySelector('app-listing-page-sizes select')!;
        expect(pageSize.value).toBe('50');
        expect(host.querySelector('.page-buttons')).toBeNull();
        pageSize.value = '100';
        pageSize.dispatchEvent(new Event('change'));
        expect(pageSizeChanged).toHaveBeenCalledWith(100);

        fixture.componentRef.setInput('meta', { ...meta, total: 21, last_page: 2 });
        fixture.detectChanges();
        expect(host.querySelector('app-listing-page-sizes')).not.toBeNull();
        host.querySelector<HTMLButtonElement>('[aria-label="Следующая страница"]')!.click();
        expect(pageChanged).toHaveBeenCalledWith(2);

        fixture.componentRef.setInput('data', []);
        fixture.componentRef.setInput('meta', meta);
        fixture.detectChanges();
        expect(host.querySelector('.pagination')).toBeNull();
    });
});
