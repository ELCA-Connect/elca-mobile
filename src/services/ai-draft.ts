import type { AiMessage } from '@/services/api';
import type { makeAiHandoff } from '@/utils/ai-chat';

type Draft = ReturnType<typeof makeAiHandoff<AiMessage>>;
// One in-memory transfer across replace; never persist health text or image URLs.
let transfer: { id: string; state: Draft } | undefined;
export function readAiDraft(id?: string) { return transfer && transfer.id === id ? transfer.state : undefined; }
export function saveAiDraft(id: string, state: Draft) { transfer = { id, state }; }
export function clearAiDraft(id?: string) { if (transfer?.id === id) transfer = undefined; }
export function resetAiDraft() { transfer = undefined; }
