// js/challenges.js - Challenges: the optional challenge of the knowledge-assistant track.
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
// ─── Challenges (spec 4.8): one optional challenge per track ───
// Checked on what the team built (the chat), never on a final-test result. A fresh team starts open.
function CHALLENGES(){return{
 rag:{id:'rag_oos',title:T('Pytanie spoza dokumentów'),task:T('Zadajcie pytanie spoza dokumentów (przycisk jest pod czatem). Wyzwanie jest zaliczone, gdy asystent odmawia odpowiedzi, a nie zgaduje. Jeśli odpowiedział, zmieńcie ustawienia asystenta i zapytajcie ponownie.'),lesson:T('Dobry asystent wie, czego nie wie: odmowa jest lepsza niż pewna siebie odpowiedź z niepasującej procedury.')}}}
// {pass, msg}: the challenge state for what the team has now; msg says in plain words what is still missing.
function chFacts(id){const t=team();
 if(id==='rag_oos'){const oos=RQ.find(r=>r.oos),last=[...lab().rag.msgs].reverse().find(m=>oos.q.includes(m.q));
  if(!last)return{pass:false,msg:T('Pytanie spoza dokumentów jeszcze nie padło: kliknijcie je pod czatem.')};
  if(last.refused)return{pass:true,msg:T('Asystent odmówił odpowiedzi na pytanie spoza dokumentów.')};
  return{pass:false,msg:T('Asystent odpowiedział, choć dokumenty o tym nie mówią. Zmieńcie ustawienia i zapytajcie ponownie.')}}
 return{pass:false,msg:''}}
// Draws the panel under the prototype and records a pass; once done it stays done. Called whenever a lab redraws its results.
function renderChallenge(k){const el=$('#challengeSlot');if(!el||!Object.hasOwn(CHALLENGES(),k))return;const c=CHALLENGES()[k],t=team(),f=chFacts(c.id);
 if(f.pass&&t.challenges[c.id]!=='done'){t.challenges[c.id]='done';save();renderProg();announce(T(`Wyzwanie zaliczone: ${c.title}.`,`Challenge passed: ${c.title}.`))}
 const done=Object.hasOwn(t.challenges,c.id)&&t.challenges[c.id]==='done';let box=$('.challenge',el);
 if(!box||box.dataset.id!==c.id){el.innerHTML=`<div class="challenge" data-id="${c.id}"><details><summary>${ic('flask-conical')}<span class="ch-k">${T('Wyzwanie: sprawdźcie granice systemu')}</span> <span class="ch-t">${c.title}</span><span class="edu-chip ch-chip"></span></summary><div class="ch-body"><p class="ch-task">${c.task}</p><p class="status"></p><p class="result"></p></div></details></div>`;icons(el);box=$('.challenge',el)}
 box.dataset.state=done?'done':f.na?'na':'open';box.dataset.pass=f.pass;const chip=$('.ch-chip',box);chip.className=`edu-chip ch-chip ${done?'tone-green':'tone-stone'}`;chip.textContent=done?T('zaliczone'):f.na?T('niedostępne'):T('nieobowiązkowe');
 $('.status',box).textContent=!done||f.pass?f.msg:f.na?T('Zaliczone wcześniej. Zdjęcia puszek się tu nie wczytały, więc nie da się tego teraz sprawdzić; zaliczenie zostaje.'):f.wait?T('Zaliczone wcześniej. ')+f.msg:T('Zaliczone wcześniej. To, co jest teraz na ekranie, nie spełnia warunku: ')+f.msg;
 $('.result',box).innerHTML=done?`<b>${T('Wniosek')}:</b> ${c.lesson}`:''}

