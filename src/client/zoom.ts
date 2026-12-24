/** Test Exclusion: the DOM and history. tests/browser/pictures.test.ts covers opening, closing and the way back. */
const PHONE = matchMedia('(max-width: 860px), (pointer: coarse)')

export function startZoom() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-zoom]')
  if (!dialog) return
  const links = [...document.querySelectorAll<HTMLAnchorElement>(':is(.work-cover, .shots, .clip) a')]
  const picture = new Image()
  dialog.append(picture)

  const show = (link: HTMLAnchorElement) => {
    const small = link.querySelector('img')!
    const [width, height] = [small, small].map((img, i) => Number(img.getAttribute(i ? 'height' : 'width'))) as [number, number]
    picture.width = Math.min(width, Math.min(innerWidth, innerHeight) * (width > height ? 2.5 : 1.5))
    picture.height = picture.width * height / width
    picture.style.backgroundImage = `url("${small.currentSrc}")`
    picture.src = link.href
    picture.alt = dialog.ariaLabel = small.alt
    if (!dialog.open) dialog.showModal()
  }
  // The open picture is a step in the history, so Back closes it and stays on the page.
  const sync = () => {
    const link = links[history.state?.zoom]
    if (link) show(link)
    else dialog.close()
  }

  for (const [i, link] of links.entries()) link.addEventListener('click', (e) => {
    if (!PHONE.matches || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const { left, top, width, height } = link.getBoundingClientRect()
    history.pushState({ zoom: i }, '')
    sync()
    // The tapped spot comes to the middle of the screen.
    dialog.scrollTo(
      picture.offsetLeft + picture.offsetWidth * (e.clientX - left) / width - innerWidth / 2,
      picture.offsetTop + picture.offsetHeight * (e.clientY - top) / height - innerHeight / 2,
    )
  })
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close())
  // Escape and Android's Back close the dialog themselves, which leaves its step in the history.
  dialog.addEventListener('close', () => { if (history.state?.zoom !== undefined) history.back() })
  addEventListener('popstate', sync)
  sync()
}
