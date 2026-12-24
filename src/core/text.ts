const CODE = /`([^`]+)`/g
const LINK = /\[([^\]]+)\]\((https:\/\/[^)\s]+|\/(?!\/)[^)\s]*)\)/g

export const inline = (text: string): string => text
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  .replace(CODE, '<code>$1</code>')
  .replace(LINK, '<a href="$2">$1</a>')

export const plain = (text: string): string => text.replace(LINK, '$1').replace(CODE, '$1')

/** Chinese has no spaces, so a title breaks best after its commas. */
export const clauses = (text: string): string[] => text.split(/(?<=，)/)
