import type { MetaModel } from '../meta.model';
import type { TemplateModel } from './template.model';

export interface TemplatesIndexResponse {
    data: TemplateModel[];
    meta: MetaModel;
}
