import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import type { OurWork } from '../../../../models/our-works/our-work.model';
import { ConfirmService } from '../../../../services/confirm.service';
import { NotificationService } from '../../../../services/notification.service';
import { OurWorkService } from '../../../../services/our-work.service';
import { PopupService } from '../../../../services/popup.service';
import { OurWorksListingComponent } from '../our-works-listing/our-works-listing';
import { OurWorksEditorComponent } from './our-works-editor';

it('keeps new photos after a failed upload and retries without duplicating the created work', async () => {
    const work: OurWork = {
        id: 8,
        name: 'Audio',
        car: 'Toyota',
        description: null,
        photos: [],
        created_at: '2026-12-17T00:00:00Z',
        updated_at: '2026-12-17T00:00:00Z',
    };
    const create = vi.fn().mockResolvedValue({ data: work });
    const addPhotos = vi
        .fn()
        .mockRejectedValueOnce(new Error('Upload failed'))
        .mockResolvedValue({ data: work });
    const resolve = vi.fn();
    const confirm = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
        providers: [
            { provide: ConfirmService, useValue: { confirm } },
            { provide: OurWorkService, useValue: { create, addPhotos } },
            { provide: PopupService, useValue: { resolve } },
            { provide: NotificationService, useValue: { success: vi.fn() } },
        ],
    });
    const fixture = TestBed.createComponent(OurWorksEditorComponent);
    fixture.detectChanges();
    const editor: OurWorksEditorComponent = fixture.componentInstance;
    const host: HTMLElement = fixture.nativeElement;
    const tabs: HTMLElement[] = Array.from(
        host.querySelectorAll<HTMLElement>('.editor-container > .tabs > [role="tab"]'),
    );
    expect(tabs.map((tab: HTMLElement) => tab.textContent?.trim())).toEqual([
        'Информация',
        'SEO',
        'Фото',
    ]);
    expect(host.querySelectorAll('app-input-field')).toHaveLength(2);
    expect(host.querySelector('app-textarea-field')).not.toBeNull();
    tabs[2].click();
    fixture.detectChanges();
    expect(host.querySelector('app-products-editor-media')).not.toBeNull();
    const files: File[] = [
        new File(['a'], 'first.jpg', { type: 'image/jpeg' }),
        new File(['b'], 'second.jpg', { type: 'image/jpeg' }),
    ];
    const input: HTMLInputElement = host.querySelector('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: files });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(host.querySelectorAll('.media-item-image')).toHaveLength(2);
    const dropped = new Event('drop', { cancelable: true });
    Object.defineProperty(dropped, 'dataTransfer', {
        value: { files: [new File(['c'], 'dropped.png', { type: 'image/png' })] },
    });
    host.querySelector('.media-dropzone')!.dispatchEvent(dropped);
    fixture.detectChanges();
    expect(host.querySelectorAll('.media-item-image')).toHaveLength(3);
    const removeButtons = host.querySelectorAll<HTMLButtonElement>('.media-item-action--danger');
    removeButtons[2].click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(confirm).toHaveBeenCalledOnce();
    expect(host.querySelectorAll('.media-item-image')).toHaveLength(2);
    editor.name.set(work.name);
    editor.car.set(work.car);

    await editor.save(new Event('submit'));
    expect(create).toHaveBeenCalledOnce();
    expect(addPhotos).toHaveBeenCalledWith(work.id, files);
    expect(editor.error()).not.toBeNull();
    expect(editor.pendingFiles()).toEqual(files);
    expect(resolve).not.toHaveBeenCalled();

    await editor.save(new Event('submit'));
    expect(create).toHaveBeenCalledOnce();
    expect(addPhotos).toHaveBeenCalledTimes(2);
    expect(editor.pendingFiles()).toEqual([]);
    expect(resolve).toHaveBeenCalledOnce();
});

it('opens both new and existing works in the standard with-tabs popup', async () => {
    const open = vi.fn().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
        providers: [
            { provide: PopupService, useValue: { open } },
            { provide: OurWorkService, useValue: {} },
            { provide: NotificationService, useValue: {} },
        ],
    });
    const listing = TestBed.createComponent(OurWorksListingComponent).componentInstance;
    vi.spyOn(listing, 'load').mockResolvedValue(undefined);
    await listing.openEditor();
    await listing.openEditor({
        id: 8,
        name: 'Audio',
        car: 'Toyota',
        description: null,
        photos: [],
        created_at: '2026-12-17T00:00:00Z',
        updated_at: '2026-12-17T00:00:00Z',
    });
    expect(open).toHaveBeenNthCalledWith(
        1,
        'Создание работы',
        OurWorksEditorComponent,
        { id: null },
        'with-tabs',
    );
    expect(open).toHaveBeenNthCalledWith(
        2,
        'Редактирование работы',
        OurWorksEditorComponent,
        { id: 8 },
        'with-tabs',
    );
});
