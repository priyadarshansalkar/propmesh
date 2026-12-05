export function cleanReply(value: string): string[] {
  const cleaned = value.replace(/\*\*([^*]+)\*\*/g, "*$1*").replace(/^#{1,6}\s*/gm, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").trim();
  const paragraphs = cleaned.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const messages: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= 4000) { messages.push(paragraph); continue; }
    for (let offset = 0; offset < paragraph.length; offset += 4000) messages.push(paragraph.slice(offset, offset + 4000));
  }
  return messages;
}
