// Pure on purpose: scripts/check-ai-chat.mjs executes this without React Native.
import type { AiMessage } from '@/services/api';
export type AiImage = { uri: string; name: string; type: string; size: number };
export type AiPrompt = { conversationId?: string; clientMessageId: string; message: string; images: AiImage[] };
// Conservative decimal MB until the backend documents an exact byte boundary.
export const AI_MAX_BYTES = 20_000_000;
export function validateAiPrompt(message: string, images: AiImage[]) {
  if (!message.trim() && !images.length) return 'Nhập câu hỏi hoặc chọn ảnh.';
  if (message.trim().length > 4000) return 'Câu hỏi tối đa 4.000 ký tự.';
  if (images.length > 3) return 'Tối đa 3 ảnh.';
  if (images.some((image) => !['image/jpeg', 'image/png', 'image/webp'].includes(image.type))) return 'Chỉ gửi được ảnh JPG, PNG hoặc WebP.';
  if (images.some((image) => !Number.isFinite(image.size) || image.size <= 0)) return 'Không đọc được dung lượng ảnh. Vui lòng chọn ảnh khác.';
  if (images.reduce((total, image) => total + image.size, 0) > AI_MAX_BYTES) return 'Tổng dung lượng ảnh quá 20 MB.';
}
export function validateAiTitle(title: string) {
  if (!title.trim()) return 'Nhập tên cuộc trò chuyện.';
  if (title.trim().length > 200) return 'Tên cuộc trò chuyện tối đa 200 ký tự.';
}
export function makeAiPrompt(clientMessageId: string, message: string, images: AiImage[], conversationId?: string): AiPrompt {
  return { clientMessageId, message: message.trim(), images: images.map((image) => ({ ...image })), ...(conversationId ? { conversationId } : {}) };
}
export function isAiDraft(text: string, images: AiImage[], prompt: AiPrompt) {
  return text.trim() === prompt.message && images.length === prompt.images.length && images.every((image, index) => image.uri === prompt.images[index].uri);
}
export type AiFailure = { prompt: AiPrompt; error: string };
export function makeAiHandoff<T extends { clientMessageId: string }>(conversationId: string, text: string, images: AiImage[], failures: AiFailure[], local: T[], sent: AiPrompt) {
  const clear = isAiDraft(text, images, sent);
  return {
    text: clear ? '' : text, images: clear ? [] : images,
    failures: failures.filter((item) => item.prompt.clientMessageId !== sent.clientMessageId).map((item) => ({ ...item, prompt: { ...item.prompt, conversationId } })),
    local: local.filter((item) => item.clientMessageId !== sent.clientMessageId),
  };
}
export function mergeAiMessages(server: AiMessage[], local: AiMessage[]) {
  const ids = new Set<string>();
  const clientIds = new Set(server.filter((item) => item.messageRole === 'USER').map((item) => item.clientMessageId));
  return [...server, ...local.filter((item) => !clientIds.has(item.clientMessageId))]
    .filter((item) => { if (ids.has(item.messageId)) return false; ids.add(item.messageId); return true; })
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
}
export function aiErrorText(code?: string) {
  const messages: Record<string, string> = {
    AI_PROVIDER_RATE_LIMITED: 'Elly đang bận. Thử lại sau ít phút.',
    AI_PROVIDER_MODEL_ACCESS_DENIED: 'Elly tạm thời không hoạt động.',
    AI_CONVERSATION_ARCHIVED: 'Cuộc trò chuyện đã lưu trữ. Hãy bắt đầu cuộc trò chuyện mới.',
    AI_CLIENT_MESSAGE_ID_CONFLICT: 'Nội dung đã thay đổi. Hãy gửi thành câu hỏi mới.',
    AI_MESSAGE_PROCESSING_CONFLICT: 'Elly đang trả lời. Vui lòng chờ tải lại cuộc trò chuyện.',
    AI_ATTACHMENT_LIMIT_EXCEEDED: 'Tối đa 3 ảnh.',
    AI_ATTACHMENT_SIZE_EXCEEDED: 'Tổng dung lượng ảnh quá 20 MB.',
    AI_ATTACHMENT_TYPE_NOT_SUPPORTED: 'Chỉ gửi được ảnh JPG, PNG hoặc WebP.',
    MESSAGE_CONTENT_TOO_LONG: 'Câu hỏi tối đa 4.000 ký tự.',
    AI_CONVERSATION_VERSION_CONFLICT: 'Cuộc trò chuyện đã thay đổi. Vui lòng mở lại rồi thử lại.',
  };
  return messages[code ?? ''] ?? 'Elly chưa trả lời kịp.';
}
