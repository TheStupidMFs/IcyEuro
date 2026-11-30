const intro=document.getElementById('intro');
const enterButton=document.getElementById('enterButton');
const soundButton=document.getElementById('soundButton');
const introAudio=document.getElementById('introAudio');
const introVideo=document.getElementById('introVideo');
const menuButton=document.getElementById('menuButton');
const nav=document.querySelector('.nav');

function setSound(on){
  introAudio.muted=!on;
  introVideo.muted=true;
  soundButton.textContent=on?'Sound on':'Sound off';
  soundButton.setAttribute('aria-pressed',String(on));
  if(on) introAudio.play().catch(()=>{});
  else introAudio.pause();
}
soundButton.addEventListener('click',()=>setSound(introAudio.muted));
enterButton.addEventListener('click',()=>{
  intro.classList.add('is-gone');
  document.body.classList.remove('intro-open');
  introAudio.pause();
  sessionStorage.setItem('enteredIcyverse','1');
});
if(sessionStorage.getItem('enteredIcyverse')==='1'){
  intro.classList.add('is-gone');
  document.body.classList.remove('intro-open');
}
menuButton.addEventListener('click',()=>nav.classList.toggle('is-open'));
document.querySelectorAll('.nav nav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('is-open')));

function twitchParent(){
  const host=location.hostname;
  return host==='localhost'?'localhost':host;
}
function applyLivePresence(live){
  const pill=document.getElementById('statusPill');
  const label=document.getElementById('broadcastLabel');
  if(pill){
    pill.classList.toggle('is-live',live);
    pill.querySelector('b').textContent=live?'LIVE NOW':'IcyEuro on Twitch';
  }
  if(label) label.textContent=live?'IcyEuro is live now':'Watch the IcyEuro channel';
  syncSignal({live,label:live?'Live now':'IcyEuro on Twitch',meta:live?'Live transmission active':'Follow to catch the next transmission'});
}
function mountPlayer({live=false,videoId=null}={}){
  const root=document.getElementById('twitchPlayer');
  const parent=encodeURIComponent(twitchParent());
  if(!videoId&&window.Twitch&&window.Twitch.Player){
    root.innerHTML='';
    const player=new Twitch.Player('twitchPlayer',{width:'100%',height:'100%',channel:'icyeuro',parent:[twitchParent()],autoplay:false,muted:true});
    player.addEventListener(Twitch.Player.ONLINE,()=>applyLivePresence(true));
    player.addEventListener(Twitch.Player.OFFLINE,()=>applyLivePresence(false));
    if(live) applyLivePresence(true);
    return;
  }
  const src=videoId
    ? `https://player.twitch.tv/?video=${encodeURIComponent(videoId)}&parent=${parent}&autoplay=false`
    : `https://player.twitch.tv/?channel=icyeuro&parent=${parent}&autoplay=false`;
  root.innerHTML=`<iframe src="${src}" allowfullscreen="true" scrolling="no" allow="autoplay; fullscreen"></iframe>`;
  document.querySelector('.signal-dot').classList.toggle('is-live',live);
}
function syncSignal({live=false,label='IcyEuro on Twitch',meta='Live and recent broadcasts'}={}){
  const mission=document.querySelector('.mission-strip');
  const missionStatus=document.getElementById('missionStatus');
  const footer=document.getElementById('footerSignal');
  const footerStatus=document.getElementById('footerStatus');
  const footerMeta=document.getElementById('footerStatusMeta');
  if(mission) mission.classList.toggle('is-live',live);
  if(missionStatus) missionStatus.textContent=live?'Live transmission active':label;
  if(footer) footer.classList.toggle('is-live',live);
  if(footerStatus) footerStatus.textContent=live?'IcyEuro is live now':label;
  if(footerMeta) footerMeta.textContent=meta;
}
function renderTwitchClips(clips=[]){
  if(!clips.length) return;
  const cards=[...document.querySelectorAll('.clip-card')];
  cards.forEach((card,index)=>{
    const clip=clips[index];
    if(!clip) return;
    card.href=clip.url;
    const image=card.querySelector('.clip-card__image');
    const thumb=(clip.thumbnail||'').replace('%{width}','960').replace('%{height}','540').replace('{width}','960').replace('{height}','540');
    if(thumb) image.style.backgroundImage=`linear-gradient(rgba(2,3,4,.08),rgba(2,3,4,.76)),url("${thumb}")`;
    const title=card.querySelector('h3');
    if(title) title.textContent=clip.title||'Latest IcyEuro clip';
    const label=card.querySelector('div:last-child > span');
    if(label) label.textContent=index===0?'LATEST TWITCH DROP':'FROM THE STREAM';
    const meta=card.querySelector('div:last-child > p');
    if(meta) meta.textContent=clip.views?`${Number(clip.views).toLocaleString()} views · Watch on Twitch`:'Watch on Twitch';
  });
}

async function loadBroadcast(){
  const pill=document.getElementById('statusPill');
  const label=document.getElementById('broadcastLabel');
  const title=document.getElementById('broadcastTitle');
  const meta=document.getElementById('broadcastMeta');
  const link=document.getElementById('broadcastLink');
  try{
    const res=await fetch('/api/twitch');
    if(!res.ok) throw new Error('API unavailable');
    const data=await res.json();
    if(data.live){
      pill.classList.add('is-live');
      pill.querySelector('b').textContent='Live now';
      label.textContent='IcyEuro is live';
      title.textContent=data.title||'Live on Twitch';
      meta.textContent=[data.game,data.viewers&&`${data.viewers} watching`].filter(Boolean).join(' · ');
      mountPlayer({live:true});
      syncSignal({live:true,label:'Live now',meta:[data.game,data.viewers&&`${data.viewers} watching`].filter(Boolean).join(' · ')||'Live on Twitch'});
    }else if(data.latestVideo){
      pill.querySelector('b').textContent=data.lastLiveLabel||'Latest broadcast';
      label.textContent='Latest VOD';
      title.textContent=data.latestVideo.title||'Latest IcyEuro broadcast';
      meta.textContent=data.latestVideo.duration||'Twitch VOD';
      link.href=data.latestVideo.url||'https://twitch.tv/icyeuro/videos';
      mountPlayer({videoId:data.latestVideo.id});
      syncSignal({label:'Next stream loading',meta:data.lastLiveLabel||'Latest VOD available now'});
    }else throw new Error('No broadcasts');
  }catch(error){
    pill.querySelector('b').textContent='IcyEuro on Twitch';
    label.textContent='Watch the IcyEuro channel';
    title.textContent='IcyEuro';
    meta.textContent='Live and recent broadcasts on Twitch';
    mountPlayer();
    syncSignal({label:'IcyEuro on Twitch',meta:'Follow to catch the next transmission'});
  }
}
loadBroadcast();

function nextPacificStream(){
  const now=new Date();
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(now).reduce((acc,part)=>{acc[part.type]=part.value;return acc;},{});
  const pacificAsUTC=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute),Number(parts.second));
  let targetPacific=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),11,0,0);
  if(pacificAsUTC>=targetPacific) targetPacific+=86400000;
  return Date.now()+(targetPacific-pacificAsUTC);
}
let countdownTarget=nextPacificStream();
function updateCountdown(){
  let remaining=Math.max(0,countdownTarget-Date.now());
  if(remaining===0){countdownTarget=nextPacificStream();remaining=countdownTarget-Date.now();}
  const days=Math.floor(remaining/86400000);
  const hours=Math.floor((remaining%86400000)/3600000);
  const minutes=Math.floor((remaining%3600000)/60000);
  const seconds=Math.floor((remaining%60000)/1000);
  const values={countDays:days,countHours:hours,countMinutes:minutes,countSeconds:seconds};
  Object.entries(values).forEach(([id,value])=>{const node=document.getElementById(id);if(node) node.textContent=String(value).padStart(2,'0');});
}
updateCountdown();
setInterval(updateCountdown,1000);
const footerYear=document.getElementById('footerYear');
if(footerYear) footerYear.textContent=new Date().getFullYear();

const sections=[...document.querySelectorAll('main section[id]')];
const navLinks=[...document.querySelectorAll('.nav nav a')];
const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      navLinks.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+entry.target.id));
    }
  });
},{rootMargin:'-40% 0px -50% 0px'});
sections.forEach(s=>observer.observe(s));

const videoModal=document.getElementById('videoModal');
const youtubePlayer=document.getElementById('youtubePlayer');
const videoExternalLink=document.getElementById('videoExternalLink');
let lastVideoTrigger=null;

function openSiteVideo(trigger){
  const id=trigger.dataset.youtube;
  if(!id) return;
  lastVideoTrigger=trigger;
  youtubePlayer.src=`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1`;
  videoExternalLink.href=trigger.href;
  videoModal.classList.add('is-open');
  videoModal.setAttribute('aria-hidden','false');
  document.body.classList.add('video-open');
  videoModal.querySelector('.video-modal__close').focus();
}
function closeSiteVideo(){
  videoModal.classList.remove('is-open');
  videoModal.setAttribute('aria-hidden','true');
  youtubePlayer.src='';
  document.body.classList.remove('video-open');
  if(lastVideoTrigger) lastVideoTrigger.focus();
}
document.querySelectorAll('[data-youtube]').forEach(card=>{
  card.addEventListener('click',event=>{
    event.preventDefault();
    openSiteVideo(card);
  });
});
document.querySelectorAll('[data-close-video]').forEach(button=>button.addEventListener('click',closeSiteVideo));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&videoModal.classList.contains('is-open')) closeSiteVideo();
});
