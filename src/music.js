// Prefer the official player. The video excerpt works even if an in-app
// browser blocks the Spotify frame or needs a direct tap for audio.
export function startMusic({clip, button, panel, details, replay}) {
  let player, ready=false, requested=true, touched=false, manualPause=false
  let spotifyPlaying=false, ended=false, started=false, rescue
  function setState(){
    const playing=spotifyPlaying||!clip.paused
    button.setAttribute('aria-pressed',String(playing))
    button.setAttribute('aria-label',playing?'Pausar Lovesong de Adele':'Reproducir Lovesong de Adele')
    button.title=button.getAttribute('aria-label')
  }
  function pause(){
    clearTimeout(rescue)
    requested=false
    if(ready)player.pause()
    clip.pause()
    spotifyPlaying=false
    setState()
  }
  function playClip(){
    if(!requested||spotifyPlaying||!clip.paused||document.hidden)return
    clip.play().catch(()=>{ setState() })
  }
  function requestPlayback(){
    requested=true
    if(ready && !started){
      player.play()
      clearTimeout(rescue)
      rescue=setTimeout(playClip,2400)
    } else if(ready && clip.currentTime===0){
      if(ended)player.restart()
      else player.resume()
      ended=false
    } else playClip()
  }
  window.onSpotifyIframeApiReady=api=>{
    api.createController(document.getElementById('spotify'),{
      uri:'spotify:track:7nm6DlSzzJTH1rk2e6EgJz',width:'100%',height:80
    },controller=>{
      player=controller
      player.addListener('ready',()=>{
        ready=true
        details.hidden=false
        if(requested && clip.paused && !started && !document.hidden)requestPlayback()
      })
      player.addListener('playback_update',({data})=>{
        const playing=!data.isPaused && !data.isBuffering
        if(playing){
          if(document.hidden){controller.pause();return}
          clearTimeout(rescue)
          started=true
          requested=true
          clip.pause()
          clip.currentTime=0
        } else if(data.isPaused && spotifyPlaying){
          requested=false
          ended=data.position>=data.duration-400 || data.position===0
        }
        spotifyPlaying=playing
        setState()
      })
    })
  }
  const script=document.createElement('script')
  script.src='https://open.spotify.com/embed/iframe-api/v1'
  script.async=true
  script.onerror=playClip
  rescue=setTimeout(playClip,3900)
  document.head.appendChild(script)
  clip.addEventListener('playing',()=>{started=true;setState()})
  clip.addEventListener('pause',setState)
  clip.addEventListener('ended',()=>{requested=false})
  function tap(){
    // Play directly in the user gesture on phones that block autoplay.
    touched=true
    requested=true
    if(ready && clip.paused && !clip.currentTime)requestPlayback()
    if(!started||!ready||clip.currentTime)playClip()
  }
  button.addEventListener('click',()=>{
    if(!clip.paused||spotifyPlaying){manualPause=true;pause()}
    else{manualPause=false;tap()}
  })
  document.querySelector('main').addEventListener('click',()=>{
    if(!started && !manualPause && !touched)tap()
  })
  replay.addEventListener('click',()=>{
    if(manualPause)return
    if(spotifyPlaying && player)player.restart()
    else if(!clip.paused)clip.currentTime=0
    else tap()
  })
  const hide=()=>{panel.classList.remove('open');details.setAttribute('aria-expanded','false');panel.inert=true}
  details.addEventListener('click',()=>{
    if(panel.classList.contains('open'))hide()
    else{panel.classList.add('open');panel.inert=false;details.setAttribute('aria-expanded','true')}
  })
  document.addEventListener('click',e=>{if(!e.target.closest('.sound'))hide()})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){hide();details.focus()}})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  setState()
}
