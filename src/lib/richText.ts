const HTML_TAG_REGEX = /<\/?[a-z][\s\S]*>/i;
const EMPTY_PARAGRAPH_REGEX = /<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi;

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/**
 * 规范化富文本内容，解决以下问题：
 * 1. 纯文本中的换行无法在 HTML 中展示；
 * 2. TipTap 产生的空 <p> 标签没有高度。
 * 3. 处理数组类型的内容（将数组转换为列表）
 */
export const normalizeRichTextContent = (content?: string | string[] | unknown) => {
  // 处理 null 或 undefined
  if (content === null || content === undefined) {
    return "";
  }

  // 处理数组类型
  if (Array.isArray(content)) {
    const items = content
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
    if (items.length === 0) return "";
    return `<ul class="custom-list">${items
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("")}</ul>`;
  }

  // 处理非字符串类型
  if (typeof content !== 'string') {
    return "";
  }

  if (!content) return "";

  let normalized = content;

  if (!HTML_TAG_REGEX.test(content)) {
    normalized = escapeHtml(content).replace(/\r\n|\r|\n/g, "<br />");
  }

  return normalized.replace(EMPTY_PARAGRAPH_REGEX, "<p><br /></p>");
};
