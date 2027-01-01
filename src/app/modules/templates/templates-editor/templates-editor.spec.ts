import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ConfirmService } from '../../../services/confirm.service';
import { IconService } from '../../../services/icon.service';
import { TemplateService } from '../../../services/template.service';
import { TemplatesEditorComponent } from './templates-editor';

describe('Template content editor', () => {
    it('deletes empty rows immediately and confirms removal when either field is filled', async () => {
        const confirm = vi.fn<ConfirmService['confirm']>();
        TestBed.configureTestingModule({
            providers: [
                { provide: ConfirmService, useValue: { confirm } },
                { provide: IconService, useValue: { getContent: async () => '' } },
                { provide: TemplateService, useValue: {} },
            ],
        });

        const fixture = TestBed.createComponent(TemplatesEditorComponent);
        const host: HTMLElement = fixture.nativeElement;
        fixture.detectChanges();
        const contentTab: HTMLButtonElement =
            host.querySelectorAll<HTMLButtonElement>('.tabs button')[1];
        contentTab.click();
        fixture.detectChanges();

        const add = (): void => {
            host.querySelector<HTMLButtonElement>('.add-entry')!.click();
            fixture.detectChanges();
        };
        const remove = async (): Promise<void> => {
            host.querySelector<HTMLButtonElement>('.remove-entry')!.click();
            await fixture.whenStable();
            fixture.detectChanges();
        };

        expect(contentTab.querySelector('.tag')?.textContent?.trim()).toBe('0');
        add();
        expect(contentTab.querySelector('.tag')?.textContent?.trim()).toBe('1');
        await remove();
        expect(contentTab.querySelector('.tag')?.textContent?.trim()).toBe('0');
        expect(confirm).not.toHaveBeenCalled();
        expect(host.querySelector('.template-entry')).toBeNull();

        add();
        const key: HTMLInputElement = host.querySelector('.template-entry input')!;
        key.value = 'heading';
        key.dispatchEvent(new Event('input'));
        confirm.mockResolvedValueOnce(false);
        await remove();
        expect(confirm).toHaveBeenCalledTimes(1);
        expect(host.querySelector('.template-entry')).not.toBeNull();

        key.value = '';
        key.dispatchEvent(new Event('input'));
        const value: HTMLTextAreaElement = host.querySelector('.template-entry textarea')!;
        value.value = 'Заголовок';
        value.dispatchEvent(new Event('input'));
        confirm.mockResolvedValueOnce(true);
        await remove();
        expect(confirm).toHaveBeenCalledTimes(2);
        expect(host.querySelector('.template-entry')).toBeNull();

        add();
        add();
        const panels: NodeListOf<HTMLElement> = host.querySelectorAll(
            '.template-content > .editor-card.template-entry',
        );
        expect(panels).toHaveLength(2);
        for (const panel of panels) {
            expect(panel.querySelector('.editor-card-header input.entry-title')).not.toBeNull();
            expect(panel.querySelector('.editor-card-body textarea')).not.toBeNull();
            expect(panel.querySelector('.editor-card-header .remove-entry')).not.toBeNull();
        }
        expect(host.querySelector('.template-content > .add-entry')).not.toBeNull();
    });
});
