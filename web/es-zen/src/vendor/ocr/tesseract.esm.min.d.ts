export interface Worker { setParameters(p: Record<string, string>): Promise<unknown>; recognize(i: Blob | HTMLCanvasElement): Promise<{ data: { text: string } }>; terminate(): Promise<unknown> }
declare const t: { createWorker(l: string, oem: number, o: Record<string, unknown>): Promise<Worker> };
export default t;
