// js/prompt-versions.js - The lab-step wrapper and shared lab hints (the prompt-version helpers left with the complaints lab).
// A classic script: it shares one global scope with the other js/ files; the load order is in rybex-ai-workshop.html.
const labStepsSync=()=>{if(typeof renderLabSteps==='function')renderLabSteps(S.sub.lab)};
// A numbered lab step (3 build, 4 experiment, 5 result): the wrapper the page and the room stations can address.
const labStep=(s,html)=>`<div class="lab-step mt" data-lab-step="${s}">${html}</div>`;
const HIST_HINT=()=>T('To wasz zapis kolejnych prób. Zmieńcie jedną rzecz naraz i zobaczcie, co się poprawiło.');
