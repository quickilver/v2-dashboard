import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { PictureFieldComponent } from './picture-field';

it('previews the selected image and restores the saved image when cleared', async () => {
    const fixture = TestBed.createComponent(PictureFieldComponent);
    fixture.componentRef.setInput('picture', '/storage/slides/saved.png');
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.picture-dropzone')).toBeNull();
    const input: HTMLInputElement = host.querySelector('input[type="file"]')!;
    const png: string =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNoUPgPAALDAaBjUKnPAAAAAElFTkSuQmCC';
    const pixels: Uint8Array<ArrayBuffer> = Uint8Array.from(atob(png), (byte) =>
        byte.charCodeAt(0),
    );
    const file: File = new File([pixels], 'slide.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const image: HTMLImageElement = host.querySelector('img')!;
    expect(image.getAttribute('src')).toMatch(/^blob:/);
    image.dispatchEvent(new Event('error'));

    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector('img')?.getAttribute('src')).toBe(`data:image/png;base64,${png}`);
    });
    expect(fixture.componentInstance.value()).toBe(file);
    expect(host.querySelector('.picture-dropzone')).toBeNull();

    host.querySelector<HTMLButtonElement>('.picture-clear')!.click();
    fixture.detectChanges();
    expect(host.querySelector('img')?.getAttribute('src')).toBe('/storage/slides/saved.png');
    expect(fixture.componentInstance.value()).toBeNull();

    fixture.componentRef.setInput('picture', '');
    fixture.detectChanges();
    expect(host.querySelector('.picture-dropzone')).not.toBeNull();
});
