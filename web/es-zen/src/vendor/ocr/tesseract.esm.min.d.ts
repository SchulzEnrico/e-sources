export interface Line { text: string; bbox: { x0: number; y0: number; x1: number; y1: number }; baseline: { x0: number; y0: number; x1: number; y1: number } }
export interface Page { text: string; blocks: { paragraphs: { lines: Line[] }[] }[] | null }
export interface Worker { setParameters(p: Record<string, string>): Promise<unknown>; recognize(i: Blob | HTMLCanvasElement, o?: Record<string, unknown>, out?: { text?: boolean; blocks?: boolean }): Promise<{ data: Page }>; terminate(): Promise<unknown> }
declare const t: { createWorker(l: string, oem: number, o: Record<string, unknown>): Promise<Worker> };
export default t;
