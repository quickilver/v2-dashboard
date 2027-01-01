import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PopupService } from '../../services/popup.service';
import { TagService } from '../../services/tag.service';
import { TagFiltersComponent } from './tag-filters';

describe('Content tag filters', () => {
    for (const modelType of ['page', 'slide'] as const) {
        it(`loads only ${modelType} tags and supports apply, cancel and reset`, async () => {
            const resolve = vi.fn();
            const listAll = vi.fn(async () => [
                { id: 1, title: 'First', slug: 'first', model_type: modelType },
                { id: 2, title: 'Second', slug: 'second', model_type: modelType },
            ]);
            TestBed.configureTestingModule({
                providers: [
                    { provide: PopupService, useValue: { resolve } },
                    { provide: TagService, useValue: { listAll } },
                ],
            });
            const fixture = TestBed.createComponent(TagFiltersComponent);
            const initial = [1];
            fixture.componentRef.setInput('modelType', modelType);
            fixture.componentRef.setInput('selectedTags', initial);
            fixture.detectChanges();
            await fixture.whenStable();
            fixture.detectChanges();
            expect(listAll).toHaveBeenCalledWith(modelType);
            const host: HTMLElement = fixture.nativeElement;
            host.querySelector<HTMLButtonElement>('.filters-group-title')!.click();
            fixture.detectChanges();
            const checkboxes = host.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
            expect(checkboxes.length).toBe(2);
            expect(checkboxes[0].checked).toBe(true);
            checkboxes[1].click();
            fixture.detectChanges();
            expect(initial).toEqual([1]);
            expect(host.querySelector('.filters-header .filters-count')?.textContent?.trim()).toBe(
                '2',
            );
            host.querySelector<HTMLButtonElement>('.filters-footer .primary')!.click();
            expect(resolve).toHaveBeenLastCalledWith([1, 2]);
            host.querySelector<HTMLButtonElement>('.filters-reset')!.click();
            fixture.detectChanges();
            expect(fixture.componentInstance.selectedTags()).toEqual([]);
            host.querySelector<HTMLButtonElement>('.filters-footer .primary')!.click();
            expect(resolve).toHaveBeenLastCalledWith([]);
            host.querySelector<HTMLButtonElement>('.filters-cancel')!.click();
            expect(resolve).toHaveBeenLastCalledWith();
        });
    }
});
