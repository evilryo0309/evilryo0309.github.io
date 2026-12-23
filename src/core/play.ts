const OUR_DEMOS = '/demos/'

interface Playable { demo?: string | readonly { name: string; href: string }[] | undefined; demoInChinese?: boolean | undefined }
/** The address to play at from a page in each language. The name is there when a work holds several games. */
export interface Play { name?: string; zh: string; en: string }

export function plays({ demo = [], demoInChinese }: Playable): Play[] {
  const english = (href: string) => (href.startsWith(OUR_DEMOS) && !demoInChinese ? `${href}?lang=en` : href)
  if (typeof demo === 'string') return [{ zh: demo, en: english(demo) }]
  return demo.map(({ name, href }) => ({ name, zh: href, en: english(href) }))
}
