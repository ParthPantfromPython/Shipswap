/* Ship Swap — local-first product prototype */
const STORAGE_KEY = "shipswap-profile-v2";
const REQUESTS_KEY = "shipswap-interest-requests-v1";
const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));

const identityOptions = [
  ["Idea Person","✳","You see possibilities and turn them into directions."],
  ["Builder","⌘","You like making the thing work."],
  ["Designer","✎","You make ideas clearer, easier, and more human."],
  ["Creator","◈","You make things people want to see and experience."],
  ["Writer","Aa","You give ideas a voice and a story."],
  ["Marketer","↗","You help good work find its audience."],
  ["Problem Solver","◎","You enjoy untangling hard questions."],
  ["Entrepreneur","△","You turn opportunities into experiments."],
  ["A bit of everything","✦","You are curious, adaptable, and hard to box in."]
];
const skillGroups = [
  {name:"Visual Arts",icon:"◫",skills:["Graphic Design","Digital Painting","Photography","3D Modeling","Illustration","Branding","UI Design"]},
  {name:"Audio & Motion",icon:"♫",skills:["Video Editing","Audio Mixing","Motion Graphics","Voice Acting","Animation","Sound Design"]},
  {name:"Writing & Design",icon:"Aa",skills:["Copywriting","Creative Writing","UX Design","Fashion Design","UI/UX","Storytelling"]},
  {name:"Technology",icon:"⌘",skills:["Web Development","App Development","AI/ML","Backend Development","Frontend Development","Game Development","Automation","No-Code","Data Science"]},
  {name:"Growth & Business",icon:"↗",skills:["Marketing","Social Media","Sales","Community Building","SEO","Business Strategy","Research","Fundraising"]},
  {name:"Other",icon:"✳",skills:["Product Management","Public Speaking","Project Management","Research","Teaching","Leadership"]}
];
const goalOptions = [
  ["I have an idea and need people","Bring my idea to life."],
  ["I want to help someone build","Contribute to a project I believe in."],
  ["I want to find a co-founder","Find a long-term building partner."],
  ["I want to exchange skills","Give help and get help in return."],
  ["I want to join projects","Find a crew and a clear role."],
  ["I want to experiment and learn","Try new things with other builders."]
];
const interestOptions = ["AI","Games","Apps","Websites","Media","Design","Education","Environment","FinTech","Health","Music","Lifestyle","E-commerce","Startups","Science","Social Impact","Other"];
const availabilityOptions = [
  ["1–3 hrs/week","A little time, consistently."],
  ["3–7 hrs/week","A few focused sessions."],
  ["7–15 hrs/week","Ready to make steady progress."],
  ["15+ hrs/week","A major part of my week."]
];
const preferredTimes = ["Weekdays","Weekends","Evenings","Flexible"];
const styleOptions = [
  ["Solo contributor","✍","I like owning a clear piece of work and delivering it."],
  ["Team player","◉","I enjoy sharing ideas, feedback, and momentum."],
  ["Leader","⚑","I like setting direction and helping a crew move forward."],
  ["Explorer","⌕","I enjoy trying things, learning, and finding new paths."],
  ["Finisher","✓","I am happiest turning loose ends into a shipped result."]
];

const mockShips = [
  {id:"studysidekick",name:"StudySidekick",category:"PRODUCT / TECHNOLOGY",interests:["Education","AI","Apps"],skills:["Frontend Development","UI Design","AI/ML","Product Management"],roles:["Frontend developer","UI designer","AI / ML"],stage:"Concept",progress:25,crew:"2 / 5",time:"3–7 hrs / week",description:"A calmer study companion that helps learners make a plan, stay focused, and learn with less friction.",lead:"Maya",why:"Your interest in learning products and your skills could help shape the first useful version."},
  {id:"smallframe",name:"SmallFrame Studio",category:"CREATIVE / MEDIA",interests:["Media","Design","Music"],skills:["Video Editing","Motion Graphics","Storytelling","Branding","Marketing"],roles:["Video editor","Motion designer"],stage:"Building",progress:48,crew:"3 / 4",time:"7–15 hrs / week",description:"A small creative crew making short films and motion-led stories for ideas worth sharing.",lead:"Arjun",why:"Your creative interests and storytelling skills fit the team's next production milestone."},
  {id:"neighbournet",name:"NeighbourNet",category:"COMMUNITY / IMPACT",interests:["Social Impact","Apps","Websites","Environment"],skills:["Web Development","Research","UI/UX","Community Building"],roles:["Web developer","Researcher","Community builder"],stage:"Concept",progress:12,crew:"1 / 6",time:"Flexible",description:"A local-first platform connecting people who can help with neighbours who need a hand.",lead:"Isha",why:"Your people-first interests pair well with the project's research and community needs."},
  {id:"orbitquest",name:"Orbit Quest",category:"GAMES / TECHNOLOGY",interests:["Games","Apps","Music","Design"],skills:["App Development","Game Development","Illustration","Sound Design","Product Management"],roles:["Sound designer","Illustrator"],stage:"Building",progress:63,crew:"4 / 5",time:"3–7 hrs / week",description:"A playful exploration game with a strange little universe, hand-built worlds, and original sound.",lead:"Dev",why:"Your game and design interests match the team's remaining creative roles."}
];
const mockPeople = [
  {name:"Maya R.",initials:"MR",role:"Product thinker · AI curious",skills:["Product Management","Research","AI/ML"],interests:["Education","AI","Apps"],reason:"Strong at shaping an idea into a clear first milestone."},
  {name:"Arjun K.",initials:"AK",role:"Frontend builder · Design-minded",skills:["Frontend Development","Web Development","UI Design"],interests:["Apps","Websites","Design"],reason:"Pairs practical development with an eye for clean user experiences."},
  {name:"Isha S.",initials:"IS",role:"Community builder · Researcher",skills:["Community Building","Research","Storytelling"],interests:["Social Impact","Education","Environment"],reason:"Great at understanding people and turning feedback into direction."},
  {name:"Dev P.",initials:"DP",role:"Game maker · Sound designer",skills:["Game Development","Sound Design","Animation"],interests:["Games","Music","Media"],reason:"Brings the creative and technical pieces of playful products together."}
];

const supabaseClient = window.shipSwapSupabase || null;
let currentUser = null;
let liveShipsCache = [];
let livePeopleCache = [];
let currentConversationId = null;
let currentInterestRequest = null;
let currentStep = 0;
let activeShipFilter = "all";
let toastTimer = null;
let currentDetailShip = null;
let detailPhase = "discover";
let authMode = "signup";

let profile = loadProfile();

function emptyProfile(){return {displayName:"",identity:[],skills:{},goals:[],interests:[],availability:"",times:[],style:"",completed:false};}
function loadProfile(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return saved && typeof saved === "object" ? {...emptyProfile(),...saved,skills:saved.skills||{}} : emptyProfile();
  } catch(error){return emptyProfile();}
}
function saveProfile(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(profile));}catch(error){}}
function escapeHtml(value){return String(value == null ? "" : value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function showToast(message){
  const toast=$("#toast");toast.textContent=message;toast.classList.add("show");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),2600);
}
function showView(view){
  $("#landingView").hidden=view!=="landing";
  $("#siteFooter").hidden=view!=="landing";
  $("#authView").hidden=view!=="auth";
  $("#onboardingView").hidden=view!=="onboarding";
  $("#discoveryView").hidden=view!=="discovery";
  $("#siteHeader").hidden=view!=="landing";
  document.body.classList.toggle("app-open",view!=="landing");
  window.scrollTo({top:0,behavior:"auto"});
}
function showAuth(mode="signup"){
  authMode=mode;
  updateAuthMode();
  $("#authMessage").textContent="";
  $("#authMessage").className="auth-message";
  showView("auth");
}
function updateAuthMode(){
  const signup=authMode==="signup";
  $("#authTitle").textContent=signup?"Create your account":"Welcome back";
  $("#authDescription").textContent=signup?"A home for your skills, ideas, and collaborations.":"Sign in to return to your Ship Profile and crew.";
  $("#authNameField").hidden=!signup;
  $("#authName").required=signup;
  $("#authPassword").autocomplete=signup?"new-password":"current-password";
  $("#authSubmit").innerHTML=signup?'Create account <span>↗</span>':'Sign in <span>↗</span>';
  $("#authToggleText").textContent=signup?"Already have an account?":"New to Ship Swap?";
  $("#authModeToggle").textContent=signup?"Sign in":"Create an account";
}
function beginOnboarding(){
  currentStep=0;renderStep();$("#stepContinue").hidden=false;showView("onboarding");
}
async function startOnboarding(){
  if(!supabaseClient){showAuth("signup");$("#authMessage").textContent="The Ship Swap database client could not load. Refresh this page and try again.";$("#authMessage").classList.add("error");return;}
  const {data,error}=await supabaseClient.auth.getSession();
  if(error||!data.session){showAuth("signup");return;}
  currentUser=data.session.user;
  await loadProfileFromDatabase();
  beginOnboarding();
}
function goHome(){
  showView("landing");$("#mainNav").classList.remove("open");$("#navToggle").setAttribute("aria-expanded","false");
}

async function loadProfileFromDatabase(){
  if(!supabaseClient||!currentUser)return;
  const {data,error}=await supabaseClient.from("profiles")
    .select("display_name,headline,identities,skills,goals,interests,availability,preferred_times,collaboration_style")
    .eq("id",currentUser.id).maybeSingle();
  if(error){console.error("Profile load failed:",error.message);return;}
  if(!data)return;
  profile={
    ...profile,
    displayName:data.display_name||currentUser.user_metadata?.display_name||"",
    identity:data.identities||[],
    skills:data.skills||{},
    goals:data.goals||[],
    interests:data.interests||[],
    availability:data.availability||"",
    times:data.preferred_times||[],
    style:data.collaboration_style||"",
    completed:!!((data.identities||[]).length&&(data.interests||[]).length)
  };
  saveProfile();
}
async function persistProfileToDatabase(){
  if(!supabaseClient||!currentUser)throw new Error("Sign in before saving your Ship Profile.");
  const {error}=await supabaseClient.from("profiles").update({
    display_name:profile.displayName||currentUser.user_metadata?.display_name||"",
    headline:profile.identity.slice(0,3).join(" · "),
    identities:profile.identity,
    skills:profile.skills,
    goals:profile.goals,
    interests:profile.interests,
    availability:profile.availability,
    preferred_times:profile.times,
    collaboration_style:profile.style,
    updated_at:new Date().toISOString()
  }).eq("id",currentUser.id);
  if(error)throw error;
}
async function handleAuthSubmit(event){
  event.preventDefault();
  if(!supabaseClient){showToast("Supabase is not available. Please refresh.");return;}
  const submit=$("#authSubmit");
  const email=$("#authEmail").value.trim();
  const password=$("#authPassword").value;
  const displayName=$("#authName").value.trim();
  const message=$("#authMessage");
  message.textContent="";
  message.className="auth-message";
  if(authMode==="signup"&&displayName.length<2){message.textContent="Please enter your name.";message.classList.add("error");return;}
  if(password.length<8){message.textContent="Use a password with at least 8 characters.";message.classList.add("error");return;}
  submit.disabled=true;
  submit.textContent=authMode==="signup"?"Creating account…":"Signing in…";
  try{
    if(authMode==="signup"){
      profile.displayName=displayName;saveProfile();
      const {data,error}=await supabaseClient.auth.signUp({
        email,password,
        options:{
          data:{display_name:displayName},
          emailRedirectTo:window.location.href.split("#")[0]
        }
      });
      if(error)throw error;
      if(!data.session){
        message.textContent="Check your inbox and confirm your email. Then return here and sign in to continue. Your onboarding answers can be entered after confirmation.";
        message.className="auth-message";
        submit.disabled=false;updateAuthMode();return;
      }
      currentUser=data.user;
      profile.displayName=displayName;
      await loadProfileFromDatabase();
      if(!profile.displayName)profile.displayName=displayName;
      saveProfile();beginOnboarding();
    }else{
      const {data,error}=await supabaseClient.auth.signInWithPassword({email,password});
      if(error)throw error;
      currentUser=data.user;
      await loadProfileFromDatabase();
      saveProfile();beginOnboarding();
    }
  }catch(error){
    message.textContent=error.message||"We couldn't complete sign-in. Please try again.";
    message.classList.add("error");
    submit.disabled=false;updateAuthMode();
  }
}
function toggleArray(key,value){
  profile[key]=profile[key].includes(value)?profile[key].filter(x=>x!==value):profile[key].concat(value);
  saveProfile();
}
function selectedCard(title,icon,description,selected,attrs){
  return '<button type="button" class="choice-card '+(selected?"selected":"")+'" aria-pressed="'+selected+'" '+attrs+'><span class="choice-icon" aria-hidden="true">'+icon+'</span><span class="choice-copy"><strong>'+escapeHtml(title)+'</strong><small>'+escapeHtml(description)+'</small></span><span class="choice-check" aria-hidden="true">'+(selected?"✓":"")+'</span></button>';
}
function renderStep(){
  const root=$("#onboardingContent");
  const count=currentStep+1;
  $("#stepCounter").textContent=String(count).padStart(2,"0")+" / 06";
  $("#progressSteps").innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<currentStep?"done":i===currentStep?"current":"")+'"></i>').join("");
  $("#stepBack").disabled=currentStep===0;
  $("#stepContinue").innerHTML=currentStep===5?'Create my profile <span>→</span>':'Continue <span>→</span>';
  $("#stepHelper").textContent=["Pick the parts of you that feel right.","Choose every skill you can bring. Add confidence when useful.","There is no wrong way to get involved.","Follow the problems and possibilities that interest you.","Be honest about the time you can give.","Choose the style that feels most like you."][currentStep];
  let markup="";
  if(currentStep===0){
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 01 · YOUR STARTING POINT</div><h1>Who are <em>you?</em></h1><p class="step-description">People are more than one thing. Pick as many as feel like you — this helps us understand the kind of builder you are.</p><div class="choice-grid identity-grid">'+identityOptions.map(([name,icon,desc])=>selectedCard(name,icon,desc,profile.identity.includes(name),'data-choice="identity" data-value="'+escapeHtml(name)+'"')).join("")+'</div>';
  }else if(currentStep===1){
    const selected=Object.keys(profile.skills);
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 02 · YOUR CONTRIBUTION</div><h1>What can you bring<br>to a <em>Ship?</em></h1><p class="step-description">Pick all the skills you can contribute. You can add a confidence level to each one — learning counts, too.</p><div class="skill-groups">'+skillGroups.map(group=>'<section class="skill-group"><div class="skill-group-head"><strong>'+group.icon+' &nbsp; '+group.name.toUpperCase()+'</strong><span>'+group.skills.filter(s=>profile.skills[s]).length+' selected</span></div><div class="skill-chips">'+group.skills.map(skill=>'<button type="button" class="skill-chip '+(profile.skills[skill]?"selected":"")+'" data-skill="'+escapeHtml(skill)+'" aria-pressed="'+!!profile.skills[skill]+'">'+escapeHtml(skill)+'</button>').join("")+'</div></section>').join("")+'</div>';
    if(selected.length){
      markup+='<div class="confidence-panel"><div class="confidence-title">YOUR SKILL CONFIDENCE · OPTIONAL</div><div class="confidence-list">'+selected.sort().map(skill=>'<label class="confidence-row"><span>'+escapeHtml(skill)+'</span><select data-confidence="'+escapeHtml(skill)+'" aria-label="Confidence in '+escapeHtml(skill)+'">'+["Learning","Comfortable","Advanced"].map(v=>'<option '+(profile.skills[skill]===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label>').join("")+'</div></div>';
    }
  }else if(currentStep===2){
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 03 · YOUR DIRECTION</div><h1>What are you looking for<br>on <em>Ship Swap?</em></h1><p class="step-description">What would make this a valuable place for you right now? Choose as many as apply.</p><div class="choice-grid goal-grid">'+goalOptions.map(([name,desc],i)=>selectedCard(name,["✳","↗","◎","⇄","⚑","⌕"][i],desc,profile.goals.includes(name),'data-choice="goals" data-value="'+escapeHtml(name)+'"')).join("")+'</div>';
  }else if(currentStep===3){
    const icons=["✳","◈","⌘","↗","▶","✎","◇","♧","↗","◎","♫","☼","▦","△","⚗","✦","＋"];
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 04 · YOUR CURIOSITY</div><h1>What would you love<br>to <em>build?</em></h1><p class="step-description">Choose the worlds, problems, and ideas you want to explore. These help us find Ships you might care about.</p><div class="interest-grid">'+interestOptions.map((name,i)=>'<button type="button" class="interest-chip '+(profile.interests.includes(name)?"selected":"")+'" data-choice="interests" data-value="'+escapeHtml(name)+'" aria-pressed="'+profile.interests.includes(name)+'"><span>'+icons[i]+'</span>'+escapeHtml(name)+(profile.interests.includes(name)?"<b>✓</b>":"")+'</button>').join("")+'</div>';
  }else if(currentStep===4){
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 05 · YOUR RHYTHM</div><h1>When can you make<br>time to <em>build?</em></h1><p class="step-description">Good collaborations respect real life. Give us a rough idea of your weekly capacity and when you tend to be around.</p><div class="availability-layout"><div><div class="sub-label">TIME I CAN GIVE EACH WEEK</div><div class="time-options">'+availabilityOptions.map(([name,desc])=>'<button type="button" class="time-option '+(profile.availability===name?"selected":"")+'" data-availability="'+escapeHtml(name)+'" aria-pressed="'+(profile.availability===name)+'">'+escapeHtml(name)+'<small>'+escapeHtml(desc)+'</small></button>').join("")+'</div></div><div><div class="sub-label">WHEN I PREFER TO COLLABORATE</div><div class="time-options single">'+preferredTimes.map(name=>'<button type="button" class="time-option '+(profile.times.includes(name)?"selected":"")+'" data-time="'+name+'" aria-pressed="'+profile.times.includes(name)+'">'+name+'</button>').join("")+'</div></div></div>';
  }else if(currentStep===5){
    markup='<div class="eyebrow"><span class="eyebrow-mark"></span> STEP 06 · YOUR WORKING STYLE</div><h1>How do you like<br>to <em>collaborate?</em></h1><p class="step-description">There is no best style. Choose the one that sounds most like how you enjoy contributing to a crew.</p><div class="style-grid">'+styleOptions.map(([name,icon,desc])=>'<button type="button" class="style-card '+(profile.style===name?"selected":"")+'" data-style="'+escapeHtml(name)+'" aria-pressed="'+(profile.style===name)+'"><span class="style-emoji">'+icon+'</span><strong>'+escapeHtml(name)+'</strong><small>'+escapeHtml(desc)+'</small></button>').join("")+'</div>';
  }
  root.innerHTML=markup;
  root.scrollIntoView({block:"start",behavior:"smooth"});
}
function validateStep(){
  const errors=[
    "Choose at least one identity card to continue.",
    "Choose at least one skill to continue.",
    "Choose at least one way you want to use Ship Swap.",
    "Choose at least one interest to continue.",
    "Choose your weekly time and at least one preferred time.",
    "Choose the collaboration style that fits you best."
  ];
  const valid=[
    profile.identity.length>0,Object.keys(profile.skills).length>0,profile.goals.length>0,
    profile.interests.length>0,!!profile.availability&&profile.times.length>0,!!profile.style
  ];
  if(!valid[currentStep]){showToast(errors[currentStep]);return false;}
  return true;
}
async function nextStep(){
  if(!validateStep())return;
  saveProfile();
  if(currentStep<5){currentStep++;renderStep();return;}
  profile.completed=true;saveProfile();
  $("#stepContinue").disabled=true;$("#stepContinue").textContent="Saving your profile…";
  try{
    await persistProfileToDatabase();
    renderCompletion();showView("onboarding");
  }catch(error){
    profile.completed=false;saveProfile();
    showToast("Your profile is saved on this device, but couldn't sync: "+(error.message||"database error"));
    $("#stepContinue").disabled=false;$("#stepContinue").innerHTML='Create my profile <span>→</span>';
  }
}
function renderCompletion(){
  $("#stepCounter").textContent="READY / 06";
  $("#progressSteps").innerHTML=Array.from({length:6},()=>'<i class="done"></i>').join("");
  $("#stepBack").disabled=true;
  $("#stepHelper").textContent="Your profile can be edited any time.";
  $("#stepContinue").hidden=true;
  const skills=Object.entries(profile.skills).map(([name,level])=>name+" · "+level);
  let markup='<div class="completion-card"><div class="completion-ship">⚑</div><div class="eyebrow"><span class="eyebrow-mark"></span> READY TO FIND YOUR CREW</div><h1>Your Ship Profile<br>is <em>ready. 🚢</em></h1><p>A starting point built around what you bring, what you care about, and how you like to work.</p><div class="profile-summary-card"><div class="summary-heading"><strong>Your Ship Profile</strong><span>LOCAL PREVIEW</span></div>';
  markup+='<div class="summary-block"><span>WHO YOU ARE</span><div class="summary-tags">'+profile.identity.map(x=>'<i class="summary-tag">'+escapeHtml(x)+'</i>').join("")+'</div></div>';
  markup+='<div class="summary-block"><span>SKILLS YOU BRING</span><div class="summary-tags">'+skills.slice(0,12).map(x=>'<i class="summary-tag">'+escapeHtml(x)+'</i>').join("")+(skills.length>12?'<i class="summary-tag">+'+(skills.length-12)+' more</i>':"")+'</div></div>';
  markup+='<div class="summary-block"><span>WHAT YOU ARE LOOKING FOR</span><div class="summary-line">'+escapeHtml(profile.goals.join(" · "))+'</div></div>';
  markup+='<div class="summary-block"><span>INTERESTS</span><div class="summary-tags">'+profile.interests.map(x=>'<i class="summary-tag">'+escapeHtml(x)+'</i>').join("")+'</div></div>';
  markup+='<div class="summary-block"><span>YOUR BUILDING RHYTHM</span><div class="summary-line">'+escapeHtml(profile.availability)+" · "+escapeHtml(profile.times.join(", "))+" · "+escapeHtml(profile.style)+'</div></div></div><button class="button button-coral" id="findShipsButton">Find my Ships <span>↗</span></button><p class="form-footnote">This is a local profile preview. Your answers stay in this browser.</p></div>';
  $("#onboardingContent").innerHTML=markup;
  $("#findShipsButton").addEventListener("click",showDiscovery);
}
function roleSkillMatch(skill,role){
  const s=skill.toLowerCase(),r=role.toLowerCase();
  return r.split(/[ /-]+/).some(word=>word.length>3&&s.includes(word))||s.split(/[ /-]+/).some(word=>word.length>3&&r.includes(word));
}
function matchingScore(ship){
  const interestHits=ship.interests.filter(x=>profile.interests.includes(x)).length;
  const skillHits=ship.skills.filter(x=>Object.keys(profile.skills).includes(x)).length;
  const roleHits=ship.roles.filter(role=>Object.keys(profile.skills).some(skill=>roleSkillMatch(skill,role))).length;
  const goalBoost=profile.goals.some(x=>x.indexOf("idea")>=0||x.indexOf("join projects")>=0)?4:0;
  let score=38+interestHits*10+skillHits*9+roleHits*5+goalBoost;
  if(ship.time==="Flexible"&&profile.times.includes("Flexible"))score+=4;
  return Math.min(97,Math.max(54,score));
}
function shipExplanation(ship){
  const shared=ship.interests.filter(x=>profile.interests.includes(x));
  const matchingSkills=ship.skills.filter(x=>Object.keys(profile.skills).includes(x));
  if(matchingSkills.length)return "Your "+matchingSkills.slice(0,2).join(" and ")+" skills could contribute directly.";
  if(shared.length)return "You both point toward "+shared.slice(0,2).join(" and ")+" — a good reason to learn more.";
  return ship.why;
}
async function showDiscovery(){
  profile.completed=true;saveProfile();
  $("#welcomeName").textContent=(profile.identity[0]||"Builder")+".";
  const pills=profile.identity.slice(0,2).concat(Object.keys(profile.skills).slice(0,3),profile.interests.slice(0,2),[profile.availability,profile.style]).filter(Boolean);
  $("#discoveryProfileStrip").innerHTML=pills.map(x=>'<span class="profile-pill">'+escapeHtml(x)+'</span>').join("");

  liveShipsCache=[];livePeopleCache=[];
  if(supabaseClient&&currentUser){
    const [shipResult,peopleResult]=await Promise.all([
      supabaseClient.from("ships")
        .select("id,created_by,title,tagline,description,category,stage,progress,weekly_commitment,crew_capacity,interests,created_at,ship_roles(id,title,description,openings)")
        .eq("status","published").order("created_at",{ascending:false}).limit(60),
      supabaseClient.from("profiles")
        .select("id,display_name,headline,identities,skills,goals,interests,availability,preferred_times,collaboration_style")
        .eq("is_public",true).neq("id",currentUser.id).limit(60)
    ]);
    if(shipResult.error)console.warn("Could not load live Ships:",shipResult.error.message);
    if(peopleResult.error)console.warn("Could not load live builders:",peopleResult.error.message);
    liveShipsCache=(shipResult.data||[]).map(row=>{
      const roleRecords=row.ship_roles||[];
      return {
        id:row.id,isLive:true,created_by:row.created_by,name:row.title,
        category:(row.category||"Other").toUpperCase(),
        interests:row.interests||[],skills:roleRecords.map(role=>role.title),
        roles:roleRecords.map(role=>role.title),roleRecords,
        stage:row.stage,progress:row.progress,
        crew:"Up to "+row.crew_capacity,time:row.weekly_commitment,
        description:(row.tagline?row.tagline+" — ":"")+row.description,
        why:"Your skills, interests, and working rhythm may complement this Ship’s current needs.",
        lead:"Team Head",capacity:row.crew_capacity
      };
    });
    livePeopleCache=(peopleResult.data||[]).map(row=>({
      id:row.id,display_name:row.display_name||"Ship Swap builder",
      initials:(row.display_name||"SS").split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase(),
      role:row.headline||((row.identities||[]).slice(0,2).join(" · ")||"Builder"),
      skills:Object.keys(row.skills||{}),interests:row.interests||[],
      style:row.collaboration_style||"Flexible"
    }));
  }

  const otherBuildersShips=liveShipsCache.filter(ship=>ship.created_by!==currentUser.id);
  const usingLiveShips=otherBuildersShips.length>0;
  const usingLivePeople=livePeopleCache.length>0;
  const shipSource=usingLiveShips?otherBuildersShips:mockShips;
  const ranked=shipSource.map(ship=>({...ship,score:matchingScore(ship)})).sort((a,b)=>b.score-a.score);
  $("#recommendedShips").innerHTML=ranked.length?ranked.slice(0,6).map(ship=>'<article class="recommend-card"><div class="recommend-top"><span class="recommend-category">'+escapeHtml(ship.category)+'</span><span class="match-score">'+ship.score+'% MATCH</span></div><h3>'+escapeHtml(ship.name)+'</h3><p>'+escapeHtml(ship.description)+'</p><div class="recommend-roles">'+ship.roles.slice(0,3).map(r=>'<span>'+escapeHtml(r)+'</span>').join("")+'</div><div class="match-explain">'+escapeHtml(shipExplanation(ship))+'</div><button class="recommend-action" '+(ship.isLive?'data-open-ship':'data-open-ship')+'="'+escapeHtml(ship.id)+'">Explore this Ship ↗</button></article>').join(""):'<div class="thread-empty">No published Ships yet. Be the first to post an idea and invite your future crew.</div>';
  const discoveryLabel=usingLiveShips&&usingLivePeople?"LIVE SHIPS + LIVE BUILDERS":usingLiveShips?"LIVE SHIPS · SAMPLE PEOPLE":usingLivePeople?"LIVE BUILDERS · EXAMPLE SHIPS":"PERSONALIZED EXAMPLE MATCHES";
  $("#discoveryStatus").innerHTML='<i></i> '+discoveryLabel;
  const peopleSource=usingLivePeople?livePeopleCache:mockPeople;
  const mySkills=Object.keys(profile.skills);
  const rankedPeople=peopleSource.map(person=>{
    const overlaps=(person.interests||[]).filter(x=>profile.interests.includes(x)).length;
    const complementary=(person.skills||[]).filter(theirSkill=>!mySkills.some(mySkill=>roleSkillMatch(mySkill,theirSkill))).length;
    const styleBoost=person.style&&person.style===profile.style?3:0;
    const score=Math.min(96,Math.max(57,52+overlaps*9+Math.min(4,complementary)*5+styleBoost));
    const reasons=[];
    if(overlaps)reasons.push("Shared interest in "+person.interests.filter(x=>profile.interests.includes(x)).slice(0,2).join(" and "));
    if(complementary)reasons.push("Brings skills that complement yours");
    if(!reasons.length)reasons.push("A different perspective for a balanced crew");
    return {...person,score,matchReason:reasons.join(" · ")};
  }).sort((a,b)=>b.score-a.score).slice(0,6);
  $("#recommendedPeople").innerHTML=rankedPeople.map(person=>'<article class="person-card"><div class="person-photo">'+escapeHtml(person.initials||"SS")+'</div><div class="person-info"><strong>'+escapeHtml(person.display_name||person.name)+'</strong><small>'+escapeHtml(person.role||"Builder")+'</small></div><span class="person-match">'+person.score+'%</span><div class="person-reason">'+escapeHtml(person.matchReason)+'.</div></article>').join("");
  const myShips=liveShipsCache.filter(ship=>ship.created_by===currentUser.id);
  $("#myShipsSection").hidden=myShips.length===0;
  $("#myShipsList").innerHTML=myShips.map(ship=>'<article class="team-request-card"><div class="team-request-top"><strong>'+escapeHtml(ship.name)+'</strong><span>'+escapeHtml(ship.stage.toUpperCase())+' · '+ship.progress+'%</span></div><p>'+escapeHtml(ship.description)+'<br><br>'+escapeHtml(ship.roles.join(" · ")||"No roles added yet")+'</p><div class="team-request-actions"><button class="accept" data-open-ship="'+ship.id+'">Open Ship & Workspace ↗</button></div></article>').join("");
  await loadTeamRequests();
  $("#stepContinue").hidden=false;
  showView("discovery");
}

async function loadTeamRequests(){
  const section=$("#teamRequestsSection");
  if(!section)return;
  if(!supabaseClient||!currentUser){section.hidden=true;return;}
  const {data:requests,error}=await supabaseClient.from("ship_interest_requests")
    .select("id,ship_id,requester_id,role_id,message,created_at")
    .eq("team_head_id",currentUser.id).eq("status","pending")
    .order("created_at",{ascending:false});
  if(error){console.warn("Could not load Ship requests:",error.message);section.hidden=true;return;}
  if(!requests||!requests.length){section.hidden=true;return;}
  const ids=[...new Set(requests.map(x=>x.requester_id))];
  const shipIds=[...new Set(requests.map(x=>x.ship_id))];
  const [profiles,ships]=await Promise.all([
    supabaseClient.from("profiles").select("id,display_name,headline").in("id",ids),
    supabaseClient.from("ships").select("id,title").in("id",shipIds)
  ]);
  const profileMap=new Map((profiles.data||[]).map(x=>[x.id,x]));
  const shipMap=new Map((ships.data||[]).map(x=>[x.id,x]));
  $("#teamRequestsList").innerHTML=requests.map(req=>{
    const person=profileMap.get(req.requester_id)||{};
    const ship=shipMap.get(req.ship_id)||{};
    return '<article class="team-request-card"><div class="team-request-top"><strong>'+escapeHtml(person.display_name||"A builder")+'</strong><span>INTEREST REQUEST</span></div><p><b>'+escapeHtml(ship.title||"Your Ship")+'</b><br>'+escapeHtml(person.headline||"Ship Swap builder")+'<br><br>'+escapeHtml(req.message)+'</p><div class="team-request-actions"><button class="accept" data-review-request="'+req.id+'" data-review-status="accepted">Accept & add to crew</button><button data-review-request="'+req.id+'" data-review-status="rejected">Decline</button></div></article>';
  }).join("");
  section.hidden=false;
}
async function reviewInterestRequest(requestId,status){
  const {error}=await supabaseClient.from("ship_interest_requests")
    .update({status:status,updated_at:new Date().toISOString()})
    .eq("id",requestId);
  if(error){showToast("Could not update request: "+error.message);return;}
  showToast(status==="accepted"?"Accepted. Crew membership is now active.":"Request declined.");
  await loadTeamRequests();
}


function startEditProfile(){
  profile.completed=false;saveProfile();currentStep=0;renderStep();$("#stepContinue").hidden=false;showView("onboarding");
}
function getRequests(){try{return JSON.parse(localStorage.getItem(REQUESTS_KEY)||"{}")}catch(error){return {};}}
function saveRequest(shipId,data){
  const requests=getRequests();requests[shipId]=data;
  try{localStorage.setItem(REQUESTS_KEY,JSON.stringify(requests))}catch(error){}
}
async function openShipDetail(shipId){
  const ship=mockShips.find(x=>x.id===shipId)||liveShipsCache.find(x=>x.id===shipId);
  if(!ship)return;
  currentDetailShip=ship;detailPhase="discover";currentConversationId=null;currentInterestRequest=null;
  if(ship.isLive&&supabaseClient&&currentUser){
    if(ship.created_by!==currentUser.id){
      const [conversation,request]=await Promise.all([
        supabaseClient.from("ship_conversations").select("id,status")
          .eq("ship_id",ship.id).eq("requester_id",currentUser.id).maybeSingle(),
        supabaseClient.from("ship_interest_requests").select("id,status,message,role_id")
          .eq("ship_id",ship.id).eq("requester_id",currentUser.id).maybeSingle()
      ]);
      if(conversation.data)currentConversationId=conversation.data.id;
      if(request.data)currentInterestRequest=request.data;
    }
    await renderLiveShipDetail();
  }else{
    renderShipDetail();
  }
  $("#detailLayer").hidden=false;document.body.style.overflow="hidden";
}
function closeShipDetail(){
  $("#detailLayer").hidden=true;document.body.style.overflow="";
  currentDetailShip=null;currentConversationId=null;currentInterestRequest=null;
}

async function renderLiveShipDetail(){
  const ship=currentDetailShip;if(!ship)return;
  const isOwner=currentUser&&ship.created_by===currentUser.id;
  let membership=false;
  if(currentInterestRequest&&currentInterestRequest.status==="accepted")membership=true;
  const roleRows=ship.roleRecords||[];
  let markup='<div class="eyebrow"><span class="eyebrow-mark"></span> '+escapeHtml(ship.category)+' · LIVE SHIP</div><h2 id="detailTitle">'+escapeHtml(ship.name)+'</h2><p>'+escapeHtml(ship.description)+'</p><div class="detail-progress"><div><span>SHIP PROGRESS</span><strong>'+ship.progress+'%</strong></div><div class="progress-track"><i style="width:'+ship.progress+'%"></i></div></div><div class="detail-subhead">THE CREW & THE RHYTHM</div><div class="detail-role-list"><div class="detail-role"><strong>Team Head</strong><span>'+(isOwner?"You": "Ship owner")+'</span></div><div class="detail-role"><strong>Weekly commitment</strong><span>'+escapeHtml(ship.time)+'</span></div><div class="detail-role"><strong>Team capacity</strong><span>'+escapeHtml(String(ship.capacity||4))+' people</span></div><div class="detail-role"><strong>Stage</strong><span>'+escapeHtml(ship.stage)+'</span></div></div><div class="detail-subhead">ROLES THIS SHIP NEEDS</div><div class="detail-role-list">'+(roleRows.length?roleRows.map(role=>'<div class="detail-role"><strong>'+escapeHtml(role.title)+'</strong><span>'+escapeHtml(String(role.openings||1))+' opening(s)</span></div>').join(""):'<div class="thread-empty">The Team Head has not added role slots yet.</div>')+'</div>';
  if(isOwner){
    markup+='<div class="interest-status"><strong>You are the Team Head.</strong><br>People can explore your Ship, talk to you first, and send an interest request. Review requests in your Crew Inbox.</div><button class="button button-dark" id="openOwnerWorkspace" style="width:100%;margin-top:15px">Open Crew Workspace <span>↗</span></button><div id="liveWorkspaceArea"></div>';
  }else if(membership){
    markup+='<div class="interest-status"><strong>You are in the crew.</strong><br>Your interest request was accepted. The Crew Workspace is now available.</div><div id="liveWorkspaceArea"></div>';
  }else if(currentInterestRequest&&currentInterestRequest.status==="pending"){
    markup+='<div class="interest-status"><strong>Interest request sent.</strong><br>The Team Head has your request. You will enter the Crew Workspace only after they accept.</div>';
  }else if(currentInterestRequest&&currentInterestRequest.status==="rejected"){
    markup+='<div class="interest-status"><strong>This request was declined.</strong><br>You are not in this Ship crew. You can still explore other Ships.</div>';
  }else if(currentConversationId){
    markup+='<div class="interest-status"><strong>Talk first. Then opt in.</strong><br>Your conversation with the Team Head is open below.</div><div id="liveConversationArea"></div><div id="liveInterestArea"></div>';
  }else{
    markup+='<div class="interest-status"><strong>Talk first. Then opt in.</strong><br>Ask the Team Head about the project and role before sending an interest request. Nobody is added automatically.</div><button class="button button-dark" id="startLiveTalk" style="width:100%;margin-top:15px">Talk to the Team Head <span>↗</span></button><p class="form-footnote">Your message stays between you and this Ship’s Team Head.</p>';
  }
  $("#detailContent").innerHTML=markup;
  if(isOwner||membership){
    $("#openOwnerWorkspace")?.addEventListener("click",()=>loadWorkspaceThread(ship.id));
    await loadWorkspaceThread(ship.id);
  }else if(currentConversationId){
    await loadLiveConversation();
  }else if(!currentInterestRequest){
    $("#startLiveTalk")?.addEventListener("click",startLiveConversation);
  }
}

async function startLiveConversation(){
  const ship=currentDetailShip;
  if(!ship||!currentUser||!supabaseClient)return;
  if(ship.created_by===currentUser.id){showToast("You are the Team Head of this Ship.");return;}
  let {data:conversation,error}=await supabaseClient.from("ship_conversations")
    .select("id,status").eq("ship_id",ship.id).eq("requester_id",currentUser.id).maybeSingle();
  if(error){showToast("Could not open conversation: "+error.message);return;}
  if(!conversation){
    const result=await supabaseClient.from("ship_conversations").insert({
      ship_id:ship.id,requester_id:currentUser.id,team_head_id:ship.created_by
    }).select("id,status").single();
    conversation=result.data;error=result.error;
    if(error){
      const retry=await supabaseClient.from("ship_conversations").select("id,status")
        .eq("ship_id",ship.id).eq("requester_id",currentUser.id).maybeSingle();
      conversation=retry.data;error=retry.error;
    }
  }
  if(error||!conversation){showToast("Could not start the conversation.");return;}
  currentConversationId=conversation.id;
  await renderLiveShipDetail();
}
async function loadLiveConversation(){
  if(!currentConversationId)return;
  const {data:messages,error}=await supabaseClient.from("ship_messages")
    .select("id,sender_id,body,created_at").eq("conversation_id",currentConversationId)
    .order("created_at",{ascending:true}).limit(100);
  if(error){$("#liveConversationArea").innerHTML='<div class="interest-status">Could not load messages: '+escapeHtml(error.message)+'</div>';return;}
  const list=messages||[];
  const rows=list.length?list.map(message=>'<div class="thread-message '+(message.sender_id===currentUser.id?"mine":"")+'">'+escapeHtml(message.body)+'<small>'+(message.sender_id===currentUser.id?"YOU":"TEAM HEAD")+' · '+new Date(message.created_at).toLocaleString()+'</small></div>').join(""):'<div class="thread-empty">Start with a thoughtful question about the Ship, the role, or how the crew works.</div>';
  $("#liveConversationArea").innerHTML='<div class="message-thread"><div class="thread-head"><span>TEAM HEAD CONVERSATION</span><button class="thread-refresh" id="refreshLiveMessages">Refresh ↻</button></div><div class="thread-messages" id="threadMessages">'+rows+'</div><form class="thread-compose" id="liveMessageForm"><textarea id="liveMessageBody" maxlength="5000" placeholder="Write a message to the Team Head…" required></textarea><button class="button button-dark" type="submit">Send message <span>↗</span></button></form></div>';
  $("#liveMessageForm").addEventListener("submit",sendLiveMessage);
  $("#refreshLiveMessages").addEventListener("click",loadLiveConversation);
  if(list.length){
    renderLiveInterestForm();
  }else{
    $("#liveInterestArea").innerHTML='<div class="interest-status">After you have talked with the Team Head, you can send a separate interest request. This keeps joining deliberate.</div>';
  }
}
async function sendLiveMessage(event){
  event.preventDefault();
  const body=$("#liveMessageBody").value.trim();
  if(!body)return;
  const {error}=await supabaseClient.from("ship_messages").insert({
    conversation_id:currentConversationId,sender_id:currentUser.id,body
  });
  if(error){showToast("Message could not be sent: "+error.message);return;}
  await loadLiveConversation();
}
function renderLiveInterestForm(){
  if(currentInterestRequest||!currentDetailShip)return;
  const roles=currentDetailShip.roleRecords||[];
  const options=roles.map(role=>'<option value="'+role.id+'">'+escapeHtml(role.title)+'</option>').join("");
  $("#liveInterestArea").innerHTML='<div class="interest-form"><label for="liveInterestRole">ROLE YOU WOULD LIKE TO CONTRIBUTE TO</label><select id="liveInterestRole"><option value="">General interest / flexible role</option>'+options+'</select><label for="liveInterestNote" style="margin-top:12px">YOUR INTEREST REQUEST TO THE TEAM HEAD</label><textarea id="liveInterestNote" maxlength="2000" placeholder="What could you contribute, and why does this Ship matter to you?" required></textarea><button class="button button-coral" id="sendLiveInterest">Send Interest Request <span>↗</span></button><p class="form-footnote">The Team Head must accept before you become a crew member.</p></div>';
  $("#sendLiveInterest").addEventListener("click",sendLiveInterest);
}
async function sendLiveInterest(){
  const ship=currentDetailShip;
  const message=$("#liveInterestNote").value.trim();
  const roleId=$("#liveInterestRole").value||null;
  if(!message){showToast("Add a short note to your request.");return;}
  const {data,error}=await supabaseClient.from("ship_interest_requests").insert({
    ship_id:ship.id,requester_id:currentUser.id,team_head_id:ship.created_by,
    role_id:roleId,message,status:"pending"
  }).select("id,status").single();
  if(error){showToast("Could not submit interest: "+error.message);return;}
  currentInterestRequest=data;
  await renderLiveShipDetail();
  showToast("Interest request sent to the Team Head.");
}
async function loadWorkspaceThread(shipId){
  const {data:messages,error}=await supabaseClient.from("ship_workspace_messages")
    .select("id,sender_id,body,created_at").eq("ship_id",shipId)
    .order("created_at",{ascending:true}).limit(120);
  if(error){const node=$("#liveWorkspaceArea");if(node)node.innerHTML='<div class="interest-status">Workspace access is not available: '+escapeHtml(error.message)+'</div>';return;}
  const rows=(messages||[]).map(message=>'<div class="thread-message '+(message.sender_id===currentUser.id?"mine":"")+'">'+escapeHtml(message.body)+'<small>'+(message.sender_id===currentUser.id?"YOU":"CREW MEMBER")+' · '+new Date(message.created_at).toLocaleString()+'</small></div>').join("");
  const node=$("#liveWorkspaceArea");if(!node)return;
  node.innerHTML='<div class="detail-subhead">CREW WORKSPACE</div><div class="message-thread"><div class="thread-head"><span>SHIP CREW CHAT</span><button class="thread-refresh" id="refreshWorkspace">Refresh ↻</button></div><div class="thread-messages">'+(rows||'<div class="thread-empty">Your crew workspace is open. Start the conversation with a next step or update.</div>')+'</div><form class="thread-compose" id="workspaceMessageForm"><textarea id="workspaceMessageBody" maxlength="5000" placeholder="Share a progress update with your crew…" required></textarea><button class="button button-dark" type="submit">Post to workspace <span>↗</span></button></form></div>';
  $("#workspaceMessageForm").addEventListener("submit",postWorkspaceMessage);
  $("#refreshWorkspace").addEventListener("click",()=>loadWorkspaceThread(shipId));
}
async function postWorkspaceMessage(event){
  event.preventDefault();
  const body=$("#workspaceMessageBody").value.trim();if(!body)return;
  const {error}=await supabaseClient.from("ship_workspace_messages").insert({
    ship_id:currentDetailShip.id,sender_id:currentUser.id,body
  });
  if(error){showToast("Could not post to workspace: "+error.message);return;}
  await loadWorkspaceThread(currentDetailShip.id);
}

function openCreateShipPanel(){
  if(!currentUser){showAuth("signup");return;}
  currentDetailShip=null;currentConversationId=null;currentInterestRequest=null;
  $("#detailContent").innerHTML='<div class="eyebrow"><span class="eyebrow-mark"></span> GIVE YOUR IDEA A DESTINATION</div><h2 id="detailTitle">Create a new Ship.</h2><p>A good Ship has a clear goal, a stage, a rhythm, and roles people can understand before they join.</p><form class="ship-create-form" id="createShipForm"><div class="auth-field"><label for="newShipTitle">SHIP NAME</label><input id="newShipTitle" maxlength="80" placeholder="e.g. StudySidekick" required></div><div class="auth-field"><label for="newShipTagline">ONE-LINE IDEA</label><input id="newShipTagline" maxlength="140" placeholder="What are you trying to make?" required></div><div class="auth-field"><label for="newShipDescription">WHAT WILL THIS SHIP BUILD?</label><textarea id="newShipDescription" maxlength="4000" minlength="20" placeholder="Explain the goal, who it helps, and what a successful launch looks like…" required></textarea></div><div class="create-form-grid"><div class="auth-field"><label for="newShipCategory">CATEGORY</label><select id="newShipCategory"><option>Technology</option><option>Creative</option><option>Social impact</option><option>Education</option><option>Games</option><option>Business</option><option>Other</option></select></div><div class="auth-field"><label for="newShipStage">CURRENT STAGE</label><select id="newShipStage"><option value="idea">Idea</option><option value="planning">Planning</option><option value="building">Building</option></select></div><div class="auth-field"><label for="newShipTime">WEEKLY COMMITMENT</label><select id="newShipTime"><option>1–3 hrs/week</option><option selected>3–7 hrs/week</option><option>7–15 hrs/week</option><option>15+ hrs/week</option><option>Flexible</option></select></div><div class="auth-field"><label for="newShipCapacity">CREW CAPACITY</label><select id="newShipCapacity"><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option><option>8</option><option>10</option></select></div></div><div class="auth-field"><label for="newShipInterests">INTEREST TAGS (COMMA-SEPARATED)</label><input id="newShipInterests" placeholder="e.g. Apps, AI, Education"></div><div class="auth-field"><label for="newShipRoles">ROLES YOU NEED (ONE PER LINE)</label><textarea id="newShipRoles" placeholder="Frontend developer&#10;UI designer&#10;AI / ML builder" required></textarea><p class="create-form-hint">Keep roles specific. People should understand what contribution the Ship needs.</p></div><button class="button button-coral" type="submit">Publish this Ship <span>↗</span></button><p class="form-footnote">Publishing makes this Ship discoverable to signed-in and public visitors. Only you can edit or archive it.</p></form>';
  $("#detailLayer").hidden=false;document.body.style.overflow="hidden";
  $("#createShipForm").addEventListener("submit",createShip);
}
async function createShip(event){
  event.preventDefault();
  if(!supabaseClient||!currentUser)return;
  const roles=$("#newShipRoles").value.split(/\n|,/).map(x=>x.trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);
  if(!roles.length){showToast("Add at least one role your Ship needs.");return;}
  const interests=$("#newShipInterests").value.split(",").map(x=>x.trim()).filter(Boolean);
  const button=$("#createShipForm").querySelector('button[type="submit"]');
  button.disabled=true;button.textContent="Publishing Ship…";
  const {data:ship,error}=await supabaseClient.from("ships").insert({
    created_by:currentUser.id,
    title:$("#newShipTitle").value.trim(),
    tagline:$("#newShipTagline").value.trim(),
    description:$("#newShipDescription").value.trim(),
    category:$("#newShipCategory").value,
    stage:$("#newShipStage").value,
    progress:0,
    weekly_commitment:$("#newShipTime").value,
    crew_capacity:Number($("#newShipCapacity").value),
    interests:interests,
    status:"published"
  }).select("id").single();
  if(error){button.disabled=false;button.textContent="Publish this Ship ↗";showToast("Could not publish Ship: "+error.message);return;}
  const roleRows=roles.map(title=>({ship_id:ship.id,title,description:"",openings:1}));
  const roleResult=await supabaseClient.from("ship_roles").insert(roleRows);
  if(roleResult.error){
    await supabaseClient.from("ships").delete().eq("id",ship.id);
    button.disabled=false;button.textContent="Publish this Ship ↗";
    showToast("Ship roles could not be saved: "+roleResult.error.message);return;
  }
  closeShipDetail();showToast("Your Ship is live. Find the crew you need.");
  await showDiscovery();
}
function renderShipDetail(){
  if(currentDetailShip&&currentDetailShip.isLive){renderLiveShipDetail();return;}

  const ship=currentDetailShip;if(!ship)return;
  const request=getRequests()[ship.id];
  const phases=["Discover","Understand role","Talk to team","Interest request","Accepted","Crew workspace"];
  const phaseIndex=request?3:detailPhase==="talk"?2:1;
  let markup='<div class="eyebrow"><span class="eyebrow-mark"></span> '+escapeHtml(ship.category)+' · SAMPLE SHIP</div><h2 id="detailTitle">'+escapeHtml(ship.name)+'</h2><p>'+escapeHtml(ship.description)+'</p><div class="detail-progress"><div><span>SHIP PROGRESS</span><strong>'+ship.progress+'%</strong></div><div class="progress-track"><i style="width:'+ship.progress+'%"></i></div></div><div class="detail-subhead">THE CREW & THE RHYTHM</div><div class="detail-role-list"><div class="detail-role"><strong>Current crew</strong><span>'+escapeHtml(ship.crew)+' members</span></div><div class="detail-role"><strong>Weekly commitment</strong><span>'+escapeHtml(ship.time)+'</span></div><div class="detail-role"><strong>Team Head</strong><span>'+escapeHtml(ship.lead)+' · demo profile</span></div><div class="detail-role"><strong>Stage</strong><span>'+escapeHtml(ship.stage)+'</span></div></div><div class="detail-subhead">ROLES THIS SHIP NEEDS</div><div class="detail-role-list">'+ship.roles.map(role=>'<div class="detail-role"><strong>'+escapeHtml(role)+'</strong><span>'+(Object.keys(profile.skills).some(skill=>roleSkillMatch(skill,role))?"Your skills may fit":"Open role")+'</span></div>').join("")+'</div><div class="detail-subhead">THE COLLABORATION PATH</div><div class="detail-process">'+phases.map((phase,i)=>'<span style="'+(i<phaseIndex?"background:#d6e6d9;color:#466a55":i===phaseIndex?"background:#f3d3c0;color:#8d5e48":"")+'">'+(i+1)+'. '+escapeHtml(phase)+'</span>').join("")+'</div>';
  if(request){
    markup+='<div class="interest-status"><strong>Interest request saved in this demo.</strong><br>Your request is stored locally as a preview. A real Team Head cannot receive or accept it until messaging and accounts are connected. The Crew Workspace remains locked.</div>';
  }else if(detailPhase==="talk"){
    markup+='<div class="interest-form"><label for="teamQuestion">TALK TO THE TEAM HEAD · QUESTION DRAFT</label><textarea id="teamQuestion" placeholder="What would you like to understand about the Ship, role, or team?"></textarea><p class="form-footnote">This demo keeps the question on this device. It is not sent to '+escapeHtml(ship.lead)+'.</p><button class="button button-dark" id="saveQuestion">Save question draft <span>↗</span></button><div id="questionSaved"></div><button class="button button-coral" id="continueInterest" style="width:100%;margin-top:10px">Preview interest request <span>→</span></button></div>';
  }else{
    markup+='<div class="interest-status"><strong>Talk first. Then opt in.</strong><br>Explore the role, understand the team, and speak with '+escapeHtml(ship.lead)+' before sending an interest request. Nobody is added to a Ship automatically.</div><button class="button button-dark" id="talkTeam" style="width:100%;margin-top:16px">Talk to the Team Head <span>↗</span></button><div class="form-footnote">Demo flow: messaging is not connected, so this opens a local question draft rather than sending a message.</div>';
  }
  $("#detailContent").innerHTML=markup;
  if(!request&&detailPhase==="talk"){
    $("#saveQuestion").addEventListener("click",()=>{
      const question=$("#teamQuestion").value.trim();
      if(!question){showToast("Write a question before saving your draft.");return;}
      saveRequest(ship.id+"-question",{question:question,createdAt:new Date().toISOString()});
      $("#questionSaved").innerHTML='<div class="interest-status">Question draft saved locally. It has not been sent to the Team Head.</div>';
      showToast("Question draft saved on this device.");
    });
    $("#continueInterest").addEventListener("click",renderInterestForm);
  }else if(!request){
    $("#talkTeam").addEventListener("click",()=>{detailPhase="talk";renderShipDetail();});
  }
}
function renderInterestForm(){
  const ship=currentDetailShip;if(!ship)return;
  $("#detailContent").innerHTML='<div class="eyebrow"><span class="eyebrow-mark"></span> INTEREST REQUEST · DEMO</div><h2 id="detailTitle">Tell '+escapeHtml(ship.lead)+' why this Ship matters to you.</h2><p>Share what you could contribute and what you would like to understand. The Team Head would review this before you enter the crew.</p><div class="interest-form"><label for="interestNote">YOUR NOTE TO THE TEAM HEAD</label><textarea id="interestNote" placeholder="I’m interested because… I could contribute…"></textarea><button class="button button-coral" id="sendInterest">Save demo interest request <span>↗</span></button><p class="form-footnote">This is saved locally only. It will not be delivered to a real person.</p></div><div class="detail-subhead">WHAT HAPPENS NEXT?</div><div class="interest-status">In the full product, '+escapeHtml(ship.lead)+' reviews your request. Only after acceptance would you enter the Crew Workspace. This demo does not simulate acceptance.</div>';
  $("#sendInterest").addEventListener("click",()=>{
    const note=$("#interestNote").value.trim();
    if(!note){showToast("Add a short note before saving your request.");return;}
    saveRequest(ship.id,{note:note,createdAt:new Date().toISOString(),status:"demo-requested"});
    renderShipDetail();showToast("Demo interest request saved locally.");
  });
}

$("#authForm").addEventListener("submit",handleAuthSubmit);
$("#authModeToggle").addEventListener("click",()=>{
  authMode=authMode==="signup"?"signin":"signup";
  $("#authMessage").textContent="";$("#authMessage").className="auth-message";
  updateAuthMode();
});
$("#createShipButton").addEventListener("click",openCreateShipPanel);
$("#signOut").addEventListener("click",async()=>{
  if(supabaseClient)await supabaseClient.auth.signOut();
  currentUser=null;profile=emptyProfile();saveProfile();goHome();
  showToast("You have signed out.");
});

document.addEventListener("click",event=>{
  const requestReview=event.target.closest("[data-review-request]");
  if(requestReview){reviewInterestRequest(requestReview.dataset.reviewRequest,requestReview.dataset.reviewStatus);return;}
  const start=event.target.closest("[data-start]");
  if(start){startOnboarding();return;}
  const home=event.target.closest("[data-home]");
  if(home){event.preventDefault();goHome();return;}
  const shipFilter=event.target.closest("[data-ship-filter]");
  if(shipFilter){
    activeShipFilter=shipFilter.dataset.shipFilter;
    $$("[data-ship-filter]").forEach(button=>{const active=button===shipFilter;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));});
    $$(".ship-card").forEach(card=>card.hidden=activeShipFilter!=="all"&&card.dataset.shipCategory!==activeShipFilter);
    return;
  }
  const detail=event.target.closest("[data-ship]");
  if(detail){openShipDetail(detail.dataset.ship);return;}
  const recommended=event.target.closest("[data-open-ship]");
  if(recommended){openShipDetail(recommended.dataset.openShip);return;}
  if(event.target.closest("[data-close-detail]")){closeShipDetail();return;}
  const choice=event.target.closest("[data-choice]");
  if(choice){
    toggleArray(choice.dataset.choice,choice.dataset.value);renderStep();return;
  }
  const skill=event.target.closest("[data-skill]");
  if(skill){
    const name=skill.dataset.skill;
    if(profile.skills[name])delete profile.skills[name];else profile.skills[name]="Comfortable";
    saveProfile();renderStep();return;
  }
  const availability=event.target.closest("[data-availability]");
  if(availability){profile.availability=availability.dataset.availability;saveProfile();renderStep();return;}
  const time=event.target.closest("[data-time]");
  if(time){toggleArray("times",time.dataset.time);renderStep();return;}
  const style=event.target.closest("[data-style]");
  if(style){profile.style=style.dataset.style;saveProfile();renderStep();return;}
});
$("#stepContinue").addEventListener("click",nextStep);
$("#stepBack").addEventListener("click",()=>{if(currentStep>0){currentStep--;renderStep();}});
$("#saveExit").addEventListener("click",()=>{saveProfile();goHome();showToast("Your progress has been saved on this device.");});
$("#editProfile").addEventListener("click",startEditProfile);
$("#returnLanding").addEventListener("click",goHome);
$("#navToggle").addEventListener("click",()=>{
  const open=$("#mainNav").classList.toggle("open");
  $("#navToggle").setAttribute("aria-expanded",String(open));
  $("#navToggle").setAttribute("aria-label",open?"Close navigation":"Open navigation");
});
$$(".main-nav a").forEach(link=>link.addEventListener("click",()=>{$("#mainNav").classList.remove("open");$("#navToggle").setAttribute("aria-expanded","false");}));
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!$("#detailLayer").hidden)closeShipDetail();});
$("#year").textContent=new Date().getFullYear();
$("#onboardingContent").addEventListener("change",event=>{
  const select=event.target.closest("[data-confidence]");
  if(select){profile.skills[select.dataset.confidence]=select.value;saveProfile();}
});
showView("landing");
