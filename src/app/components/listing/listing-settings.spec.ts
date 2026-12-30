import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { IconService } from '../../services/icon.service';
import { ListingColumn } from '../../models/listing.model';
import { ListingColumnsSettingsComponent } from './listing-columns-settings/listing-columns-settings';
import { ListingSizesComponent } from './listing-sizes/listing-sizes';

describe('Listing settings dropdowns', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [{ provide: IconService, useValue: { getContent: async () => '' } }],
        });
    });

    it('opens the size menu, shows the active option and emits the chosen size', () => {
        const fixture = TestBed.createComponent(ListingSizesComponent);
        const changed = vi.fn();
        fixture.componentInstance.changed.subscribe(changed);
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        host.querySelector<HTMLButtonElement>('.sizes-settings-toggle')!.click();
        fixture.detectChanges();
        expect(host.querySelector('.sizes-settings-toggle')?.getAttribute('aria-expanded')).toBe('true');
        expect(host.querySelector('.sizes-settings-item.is-active')?.getAttribute('aria-pressed')).toBe('true');
        expect(host.querySelector('.sizes-settings-item.is-active app-icon')).not.toBeNull();

        const options: HTMLButtonElement[] = Array.from(host.querySelectorAll('.sizes-settings-item'));
        options[2].click();
        fixture.detectChanges();
        expect(changed).toHaveBeenCalledWith('small');
        expect(host.querySelector('.sizes-settings-panel')).toBeNull();
    });

    it('keeps the column selection, order and closing behavior unchanged', () => {
        const fixture = TestBed.createComponent(ListingColumnsSettingsComponent);
        const columns: ListingColumn[] = [
            { key: 'name', title: 'Название' },
            { key: 'display', title: 'Отображение' },
            { key: 'id', title: 'ID' },
        ];
        fixture.componentRef.setInput('available', columns);
        fixture.componentRef.setInput('visibleKeys', ['name', 'display', 'id']);
        const changed = vi.fn();
        fixture.componentInstance.changed.subscribe(changed);
        fixture.detectChanges();

        const host: HTMLElement = fixture.nativeElement;
        host.querySelector<HTMLButtonElement>('.columns-settings-toggle')!.click();
        fixture.detectChanges();
        expect(host.querySelector('.columns-settings-header')?.textContent).toContain('Настройка колонок');
        const checkboxes: HTMLInputElement[] = Array.from(host.querySelectorAll('input[type="checkbox"]'));
        expect(checkboxes.every((checkbox) => checkbox.checked)).toBe(true);
        checkboxes[1].click();
        fixture.detectChanges();
        expect(changed).toHaveBeenLastCalledWith(['name', 'id']);

        fixture.componentInstance.onDragStart(0);
        fixture.componentInstance.onDrop(1);
        fixture.detectChanges();
        expect(changed).toHaveBeenLastCalledWith(['id', 'name']);

        host.querySelector<HTMLButtonElement>('.columns-settings-close')!.click();
        fixture.detectChanges();
        expect(host.querySelector('.columns-settings-panel')).toBeNull();
    });
});
