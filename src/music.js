// This local file contains just the requested passage. Starting at zero
// also works in mobile browsers that delay loading metadata until a tap.
export function startMusic({clip, button, replay}) {
  let firstPlay = true
  let manuallyPaused = false

  function syncButton() {
    const playing = !clip.paused && !clip.ended
    button.setAttribute('aria-pressed', String(playing))
    button.title = playing ? 'Pausar Lovesong de Adele' : 'Reproducir Lovesong de Adele'
    button.setAttribute('aria-label', button.title)
  }

  async function play() {
    try {
      await clip.play()
    } catch (error) {
      if (firstPlay && error.name === 'NotAllowedError') {
        button.classList.add('needs-tap')
      }
      syncButton()
    }
  }

  clip.addEventListener('playing', () => {
    firstPlay = false
    button.classList.remove('needs-tap')
    syncButton()
  })
  clip.addEventListener('pause', syncButton)
  clip.addEventListener('ended', syncButton)

  // Keep play() in the gesture handler for Safari and in-app browsers.
  const beginOnTap = () => {
    if (firstPlay && clip.paused && !manuallyPaused) play()
  }
  const main = document.querySelector('main')
  main.addEventListener('pointerup', beginOnTap)
  main.addEventListener('click', beginOnTap)

  button.addEventListener('click', () => {
    manuallyPaused = !clip.paused
    if (manuallyPaused) clip.pause()
    else play()
  })

  replay.addEventListener('click', () => {
    clip.currentTime = 0
    if (!manuallyPaused) play()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clip.pause()
    else if (firstPlay && !manuallyPaused) play()
  })

  syncButton()
  if (!document.hidden) play()
}
