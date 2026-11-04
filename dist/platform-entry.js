/* Pure entry decisions: no browser state, storage, requests or enrollment. */
const publicRoutes = new Set(['welcome','about','help','privacy','contact']);
const applicationPath = /^(?:home|careers|courses|training|news-training|cases|workspace|portfolio|transfer|admin|profile|report|assessment(?:\/(?:pre|post))?|learning(?:\/(?:overview|documents|reports|assessments|export|history))?|exams(?:\/(?:samples|practice|papers?|attempt|result|wrong|history|admin|question|appeals?)(?:\/[a-zA-Z0-9_.:-]+)*)?|(?:career|course|lesson|case|evidence)\/[a-zA-Z0-9_.:-]+|(?:explore|improve|project)\/ai-pm)$/;

export function safeNext(value, fallback = 'home') {
 if (typeof value !== 'string' || !value || /^[\s]|[\s]$/.test(value) || /[\\\u0000-\u001f\u007f]/.test(value) || value.startsWith('//')) return fallback;
 let route=value.replace(/^#\/?/, '').replace(/^\//, '');
 if (!route || route.includes('#') || route.startsWith('/')) return fallback;
 let decoded=route;
 try {
  for(let i=0;i<4 && /%[0-9a-f]{2}/i.test(decoded);i++) decoded=decodeURIComponent(decoded);
  if (/%[0-9a-f]{2}/i.test(decoded) || /[\\\u0000-\u001f\u007f]/.test(decoded)) return fallback;
  const pathname=route.split('?')[0],plain=decoded.split('?')[0];
  if (/%(?![0-9a-f]{2})/i.test(pathname) || /(?:^|\/)\.{1,2}(?:\/|$)/.test(plain) || plain.split('/').length!==pathname.split('/').length || plain.includes('#')) return fallback;
  route=route.replace(/^learn(?=\/|\?|$)/,'learning');
  if (!applicationPath.test(plain.replace(/^learn(?=\/|$)/,'learning'))) return fallback;
 } catch { return fallback; }
 return route;
}

export function entryDecision({route = '', user = null, session = 'ready'} = {}) {
 const requested=String(route || 'welcome'),[path,search='']=requested.split(/\?(.*)/s),query=new URLSearchParams(search);
 if(session !== 'ready')return {route:requested,surface:'welcome',hold:true};
 if(publicRoutes.has(path))return {route:requested,surface:'welcome'};
 const auth=path==='login' || path==='register',onboarding=path==='onboarding';
 const target=safeNext(auth || onboarding ? query.get('next') : requested);
 if(!user) {
  if(path==='home')return {route:'welcome',surface:'welcome'};
  if(auth)return {route:`${path}?next=${encodeURIComponent(target)}`,surface:'auth'};
  return {route:`login?next=${encodeURIComponent(target)}`,surface:'auth'};
 }
 if(onboarding)return {route:`onboarding?next=${encodeURIComponent(target)}${/^[0-2]$/.test(query.get('step') || '')?`&step=${query.get('step')}`:''}`,surface:'onboarding'};
 if(Number(user.profile?.onboardingVersion || 0)<1)return {route:`onboarding?next=${encodeURIComponent(target)}`,surface:'onboarding'};
 return {route:target,surface:'app'};
}

export function finishDestination(next, destination) {
 const route=safeNext(next);
 if(route==='home' && (destination==='careers' || destination==='courses'))return {route:destination,learningIntent:destination==='careers'?'explore':'improve'};
 return {route};
}

export function headerModule(route) {
 const root=String(route || '').split(/[/?]/)[0];
 return ({career:'careers',explore:'careers',course:'courses',lesson:'courses',improve:'courses',case:'training',cases:'training',project:'training',workspace:'training','news-training':'training',report:'learning',portfolio:'learning',evidence:'learning',transfer:'learning',assessment:'learning',admin:'profile'})[root] || root;
}
