export class ProductMetadataJobError extends Error {
    constructor(message: string, readonly providerResponse?: string) {
        super(message);
    }
}
