import { UUID } from "node:crypto";

export enum SourceType {
    Text = "text",
    Image = "image",
    Chat = "chat"
}

export interface Capture {
    id: UUID;
    rawContent: string;
    // Q: maybe this could be constrained to a limited type?
    sourceType: string;
    createdAt: string;
}

export interface QueryCaptureOptions {
    source_type?: string;
    before?: string;
    after?: string;
    limit?: number;
}
