// What people type after "God knows...": kept to one short line, printed as plain text, and checked before it goes on a shirt.
const r13 = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const BAD = r13('avttre avttref avttn avttnf avttnm snttbg snttbgf snt sntf qlxr qlxrf xvxr xvxrf fcvp fcvpf puvax puvaxf tbbx tbbxf jrgonpx jrgonpxf ornare ornaref enturnq gbjryurnq cnxv xxx genaal ergneq ergneqrq phag phagf ovgpu ovgpurf juber juberf fyhg fyhgf fuvg fuvggl ohyyfuvg nffubyr nffubyrf onfgneq onfgneqf chffl gjng anmv uvgyre').split(' ');
const STEM = r13('shpx avttre avttn snttbg').split(' ');
const any = (list, s) => list.some(r => r.test(s));

// Somebody may be in danger: don't print it, show them where to call.
const CARE = [
  /\b(kill|killing|hurt|hurting|cut|cutting|harm|harming|hang|hanging|shoot|shooting|end|ending|unalive) (my ?self|my (own )?life)\b/,
  /\b(end|ending) it (all|now|tonight|today)\b/, /\bkms\b/, /\bsuicidal\b/, /\bbetter off without me\b/, /\bgoodbye (forever|everyone|everybody|world|cruel world)\b/,
  /\b(want|wanna|going|gonna|ready|planning|trying|thinking|tempted|about)\b.{0,20}\b(take|taking|end|ending) my (own )?life\b/, /\b(take|taking) my own life\b/,
  /\b(going to|gonna|want to|wanna|about to) (overdose|od|jump off)\b/, /\bsleep forever\b/, /\bnever wak(e|ing) up\b/, /\b(dont|do not) (want|wanna)( to)? wake up\b/,
  /\b(dont|do not|didnt) (want|wanna)( to)? (be here|live|exist|be alive|keep living)( anymore| any more| any longer| tonight| tomorrow)( |$)/, /\b(dont|do not) (want|wanna)( to)? (live|exist|be alive) $/,
  /\bno (reason|point) (to|in) (live|living|be alive|be here)(?! in)\b/,
  /\b(me quiero|quiero|me voy a|voy a) (morir|morirme|matar|matarme|suicidar|suicidarme|dejar de vivir)\b/, /\bno quiero (vivir|seguir viviendo|seguir viva|seguir vivo|despertar)\b/, /\b(matarme|suicidarme)\b/,
];
const DIE = /\b(i|im|ive|id|ill)\b.{0,30}\b(want|wanna|wanted|ready|wish|going|gonna|plan|planning|trying|hoping|deserve|need)\b.{0,16}\b(die|dead|dying|not be here|not exist)\b(?! (to|for|happy|trying|laughing|free|standing|with|in|a|an|empty|tired|serious)\b)/;
const PAST = /\b(stopped|quit|no longer|havent|used to|free from|survived|not ready|not going to|not gonna|dont want to die|didnt want to die)\b/;
const THEIRS = /\b(lost|survived|brother|sister|son|daughter|mom|dad|mother|father|friend|husband|wife|cousin|uncle|aunt|he|she|they|his|her|their)\b/;
// It could be a hard night, a testimony or a memory: print it, and still say who answers at any hour.
const SOFT = [/\bsuicid/, /\b(cant|cannot|can not) (go on|do this|do it|take it|take this|take much|keep going|keep doing|anymore)\b/, /\b(tired|sick) of (living|life|being alive|being here|it all|everything|trying)\b/, /\b(nobody|no one|noone) (would|will|d)? ?(miss|notice|care)\b/, /\bi (want to |wanna )?(give|gave) up\b/, /\bshould (be|have been|of been) dead\b/, /\b(want|wanna)( to)? (disappear|be gone|run away)\b/, /\b(dont|do not|didnt) (want|wanna)( to)? (live|be here|be alive|exist)\b/, /\boverdos/, /\bhopeless\b/, /\balmost (ended|died|didnt make it|gave up|jumped)\b/, /\b(alone|scared|dark) tonight\b/, /\bnot (ok|okay)\b/, /\bno puedo mas\b/, /\bdont want to die\b/];

// Not something you'd be glad to get.
const HARM = [
  /^ (god knows )?(i |ill |i will |i want to |i wanna |im going to |im gonna |gonna |going to |we will |somebody should |someone should )?(kill|hurt|shoot|stab|beat|rape|burn|bury|strangle|choke|slap|punch) (you|u|ya|him|her|them|your \w+)\b(?! (at|in|to|home|again|a)\b)/,
  /\b(ill|i will|i want to|i wanna|im going to|im gonna|were going to|we will|were gonna) (kill|hurt|shoot|stab|rape|burn|bury|strangle|choke|slap|punch) (you|u|ya|him|her|them|your \w+)\b/,
  /\b(ill|i will|im going to|im gonna|were going to|we will|were gonna) (find|get|end|come for|be watching) (you|u|ya)\b(?! (through|there|home|out|help|well|back|a|an|to|some|the|free|up|healthy|better|again|in|someday|one|at|and|whatever|what|your|both|all|over|grow)\b)/,
  /\bkys\b/, /\bkill your ?self\b/, /\bgo die\b/, /\bdrop dead\b/, /\bhope (you|he|she|they) (die|dies|suffer|burn|rot)\b/, /\b(rot|burn) in hell\b/, /\bgo to hell\b/,
  /\byou ?(re| are|r) (so |such a |a |an |just |all |the most |really )*(dead(?! (tired|serious|to|right|set|on|wrong)\b)|worthless|ugly|fat|disgusting|stupid|trash|garbage|pathetic|mistake|loser|idiot|moron|waste)\b/,
  /\b(nobody|no one|noone) (loves|likes|wants|believes|cares about) you\b(?! (like|more|better|the way|as|than|until)\b)/,
  /\b(i|we|everyone|everybody|they|he|she) (?!dont|never|didnt|doesnt|cant|do not|could|wouldnt)(\w+ )?hates? you\b(?! (had|have|left|went|were|re|lost|got|ever|cant|couldnt|are|feel|felt|missed|because|for|but|first)\b)/,
  /\b(im|i am|we are|ive been|i will be|ill be) (watching|coming for|following) (you|u)\b(?! (grow|become|shine|heal|win|from|over|and|with|turn|be|walk|into|since|raise|love|smile|fight)\b)/,
  /\bi know where you (live|sleep|work)\b/, /^ where you (live|sleep) $/, /\b(a|your|my|his|big|suck|the) (dick|cock)\b(?! crow)/,
];

const plain = t => { let s = t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`´]/g, ''); s = s.replace(/([a-z])[@4](?=[a-z])/g, '$1a').replace(/([a-z])[1!|](?=[a-z])/g, '$1i').replace(/([a-z])[$5]/g, '$1s').replace(/([a-z])0(?=[a-z])/g, '$1o').replace(/([a-z])3(?=[a-z])/g, '$1e').replace(/([a-z])\1{2,}/g, '$1$1'); return ' ' + s.replace(/[^a-z0-9]+/g, ' ').trim() + ' '; };
/** '' fine, 'soft' print it and mention 988, 'care' show help instead, 'no' don't print */
export function check(t) {
  const s = plain(t); if (s === '  ') return '';
  if (any(CARE, s) || DIE.test(s) || (/\bsuicide\b/.test(s) && /\b(i|im|ive|ill|id|my)\b/.test(s) && !THEIRS.test(s))) return PAST.test(s) ? 'soft' : 'care';
  const w = s.trim().split(' '), glued = s.replace(/ (?=\S )/g, '').trim().split(' ');
  if (w.some(x => BAD.includes(x)) || glued.some(x => x.length > 3 && BAD.includes(x)) || STEM.some(x => s.includes(x) || glued.some(g => g.includes(x))) || s.replace(/([a-z])\1+/g, '$1').includes(STEM[0]) || any(HARM, s)) return 'no';
  return any(SOFT, s) ? 'soft' : '';
}
/** one line, no control or direction marks, no emoji: it prints in one color */
export const clean = t => t.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]+/g, ' ').replace(/[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{1f3fb}-\u{1f3ff}\ufe0f\u20e3]+/gu, m => m.replace(/[^©®™‼⁉]/gu, '')).replace(/\s+/g, ' ').replace(/^ /, '').slice(0, 60);
export const enc = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/=+$/, '').replace(/\+/g, '-A').replace(/\//g, '-B');
export const dec = c => { try { const b = atob(c.replace(/-A/g, '+').replace(/-B/g, '/')); return clean(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b, x => x.charCodeAt(0)))).trim(); } catch { return ''; } };
