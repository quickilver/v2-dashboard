import type { TemplateEntry } from './template-entry.model';

export interface TemplateModel {
    id: number;
    title: string;
    key: string;
    content: TemplateEntry[];
}
