
(() => {
  const synth=window.speechSynthesis;
  const supported=!!(synth&&window.SpeechSynthesisUtterance);
  let active=null,utter=null,frVoice=null;

  function pickVoice(){
    if(!supported)return null;
    const v=synth.getVoices?.()||[];
    frVoice=v.find(x=>/^fr-FR$/i.test(x.lang))||v.find(x=>/^fr/i.test(x.lang))||null;
    return frVoice;
  }
  if(supported){pickVoice();synth.addEventListener?.('voiceschanged',pickVoice)}

  function stop(){
    if(!supported)return;
    synth.cancel();
    if(active)active.classList.remove('is-speaking');
    active=null;utter=null;
  }
  function speak(text,b){
    if(!supported)return;
    if(active===b&&b.classList.contains('is-speaking')){stop();return}
    stop();
    const clean=String(text||'').replace(/\s+/g,' ').trim();
    if(!clean)return;
    const u=new SpeechSynthesisUtterance(clean);u.lang='fr-FR';u.rate=.92;u.pitch=1;u.volume=1;
    const v=frVoice||pickVoice();if(v)u.voice=v;
    active=b;utter=u;b.classList.add('is-speaking');
    const done=()=>{if(utter===u)stop()};u.onend=done;u.onerror=done;synth.speak(u);
  }

  function addReadableSpeakers(){
    document.querySelectorAll('.readable').forEach(host=>{
      if(host.dataset.ttsReady)return;
      host.dataset.ttsReady='1';
      const clone=host.cloneNode(true);clone.querySelectorAll('.speaker').forEach(x=>x.remove());
      const text=(clone.textContent||'').replace(/\s+/g,' ').trim();
      if(!text)return;
      const b=document.createElement('button');b.type='button';b.className='speaker';b.dataset.speak=text;b.setAttribute('aria-label','Lire ce texte');b.textContent='🔊';
      host.appendChild(b);
    });
  }
  addReadableSpeakers();
  new MutationObserver(addReadableSpeakers).observe(document.body,{childList:true,subtree:true});

  document.addEventListener('click',e=>{
    const b=e.target.closest('.speaker');if(!b)return;
    e.preventDefault();e.stopPropagation();
    speak(b.dataset.speak||'',b);
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',stop);
})();
