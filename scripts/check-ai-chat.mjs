import assert from 'node:assert/strict';
import { clearAiDraft, readAiDraft, resetAiDraft, saveAiDraft } from '../src/services/ai-draft.ts';
import { aiAnswerBlocks, aiErrorText, isAiDraft, makeAiHandoff, makeAiPrompt, mergeAiMessages, validateAiPrompt, validateAiTitle } from '../src/utils/ai-chat.ts';
const image = { uri: 'file:///probe.png', name: 'probe.png', type: 'image/png', size: 100 };
assert.ok(validateAiPrompt('', []));
assert.equal(validateAiPrompt('a'.repeat(4000), []), undefined);
assert.ok(validateAiPrompt('a'.repeat(4001), []));
assert.equal(validateAiPrompt(' ', [image]), undefined);
assert.equal(validateAiPrompt('', [image, image, image]), undefined);
assert.ok(validateAiPrompt('', [image, image, image, image]));
assert.ok(validateAiPrompt('', [{ ...image, type: 'image/gif' }]));
assert.ok(validateAiPrompt('', [{ ...image, size: 20_000_001 }]));
assert.equal(validateAiPrompt('', [{ ...image, size: 20_000_000 }]), undefined);
assert.ok(validateAiPrompt('', [{ ...image, size: undefined }]));
assert.ok(validateAiTitle(' '));
assert.ok(validateAiTitle('x'.repeat(201)));
assert.equal(validateAiTitle(' Elly '), undefined);
const prompt = makeAiPrompt('uuid', '  Kiểm thử  ', [image]);
assert.equal(prompt.message, 'Kiểm thử');
assert.equal(prompt.clientMessageId, 'uuid');
assert.equal(prompt.images[0].uri, image.uri);
assert.equal(isAiDraft('Kiểm thử', [image], prompt), true);
assert.equal(isAiDraft('Bản nháp mới', [image], prompt), false, 'Retrying an older failed prompt must not clear a new draft');
const failed = { prompt: makeAiPrompt('other', 'Older failure', [image]), error: 'offline' };
const handoff = makeAiHandoff('conversation', 'Bản nháp mới', [image], [failed, { prompt, error: 'offline' }], [{ clientMessageId: 'other' }, { clientMessageId: 'uuid' }], prompt);
assert.equal(handoff.text, 'Bản nháp mới');
assert.equal(handoff.images[0].uri, image.uri);
assert.equal(handoff.failures.length, 1);
assert.equal(handoff.failures[0].prompt.conversationId, 'conversation');
assert.deepEqual(handoff.local, [{ clientMessageId: 'other' }]);
assert.equal(makeAiHandoff('conversation', 'Kiểm thử', [image], [], [], prompt).text, '');
saveAiDraft('conversation', handoff);
assert.equal(readAiDraft('other'), undefined, 'Drafts belong to one conversation');
assert.equal(readAiDraft('conversation').text, 'Bản nháp mới');
clearAiDraft('other');
assert.ok(readAiDraft('conversation'));
clearAiDraft('conversation');
assert.equal(readAiDraft('conversation'), undefined);
saveAiDraft('conversation', handoff);
resetAiDraft();
assert.equal(readAiDraft('conversation'), undefined, 'Sign-out must clear the transfer');
image.name = 'changed.png';
assert.equal(prompt.images[0].name, 'probe.png', 'A retry snapshot must not mutate with the picker selection');
assert.ok(aiErrorText('AI_PROVIDER_RATE_LIMITED').includes('bận'));
assert.ok(aiErrorText('AI_CONVERSATION_ARCHIVED').includes('lưu trữ'));
assert.ok(/nội dung/i.test(aiErrorText('AI_CLIENT_MESSAGE_ID_CONFLICT')));
const server = [{ messageId: 'server', clientMessageId: 'uuid', messageRole: 'USER', sequenceNumber: 1 }];
const local = [{ messageId: 'local', clientMessageId: 'uuid', messageRole: 'USER', sequenceNumber: 999 }];
assert.deepEqual(mergeAiMessages(server, local), server);
assert.equal(mergeAiMessages([...server, ...server], []).length, 1);
// Answers arrive as light Markdown: bullets, numbered steps, headings and **bold** become blocks, no raw marks.
assert.deepEqual(aiAnswerBlocks('Chào bạn.\n\n**Nên đi khám nếu:**\n*   Nhịp tim **dưới 50**.\n- Chóng mặt\n2. Gọi 115\n### Lưu ý'), [
  { kind: 'text', spans: [{ text: 'Chào bạn.', bold: false }] },
  { kind: 'text', spans: [{ text: 'Nên đi khám nếu:', bold: true }] },
  { kind: 'bullet', marker: '•', spans: [{ text: 'Nhịp tim ', bold: false }, { text: 'dưới 50', bold: true }, { text: '.', bold: false }] },
  { kind: 'bullet', marker: '•', spans: [{ text: 'Chóng mặt', bold: false }] },
  { kind: 'bullet', marker: '2.', spans: [{ text: 'Gọi 115', bold: false }] },
  { kind: 'text', spans: [{ text: 'Lưu ý', bold: true }] },
]);
assert.deepEqual(aiAnswerBlocks('Không có dấu gì'), [{ kind: 'text', spans: [{ text: 'Không có dấu gì', bold: false }] }]);
assert.deepEqual(aiAnswerBlocks('  \n\n'), []);
console.log('AI: validation, immutable retry payload and message reconciliation PASS');
