/* Ship Swap shared workspace — runs on the same Supabase project as Shipmates & Ideas. */
(function(){
  "use strict";
  const db=window.shipSwapSupabase;
  const root=()=>document.getElementById("workspaceApp");
  const state={
    uid:null,user:null,profile:null,ships:[],people:[],members:[],requests:[],saved:[],
    conversations:[],notifications:[],page:"dashboard",search:"",category:"",requestTab:"incoming",
    activeShip:null,activeConversation:null,messages:[],tasks:[],activeCrew:[],workTasks:[],stageFilter:"",modal:null,loadError:""
  };
  const esc=(v)=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const skillRows=()=>Array.isArray(state.profile&&state.profile.skills)?state.profile.skills:[];
  const skillNames=()=>skillRows().map(x=>x&&x.name).filter(Boolean);
  const rolesOf=(ship)=>Array.isArray(ship.open_roles)?ship.open_roles.map(x=>typeof x==="string"?{title:x,skills:[]}:x).filter(x=>x&&x.title):[];
  const neededOf=(ship)=>Array.from(new Set([...(ship.needed_roles||[]),...rolesOf(ship).map(x=>x.title)]));
  const ownerName=(id)=>{const p=state.people.find(x=>x.id===id)||(state.profile&&state.profile.id===id?state.profile:null);return p&&p.display_name||"Ship Swap member";};
  const mine=(ship)=>ship.created_by===state.uid;
  const memberOf=(shipId)=>state.members.some(m=>m.ship_id===shipId);
  const ownerOf=(shipId)=>state.members.some(m=>m.ship_id===shipId&&m.is_owner);
  const myShips=()=>state.ships.filter(s=>mine(s)||memberOf(s.id));
  const liveShips=()=>state.ships.filter(s=>s.looking_for_crew!==false);
  const pageNames=[
    ["dashboard","⌂","Dashboard"],["opportunities","✦","Opportunities"],["explore","⌕","Explore"],
    ["match","✧","Skill matches"],["people","♧","People"],["skillswap","⇄","SkillSwap"],
    ["my-ships","⚓","My Ships"],["my-work","▣","My Work"],["saved","♡","Saved Ships"],["requests","✉","Requests"],["messages","▤","Messages"],["profile","◉","Profile"],
    ["notifications","♢","Notifications"],["settings","⚙","Settings"]
  ];
  const scoreShip=(ship)=>{
    const mineSkills=skillNames().map(x=>x.toLowerCase());
    const roleSkills=[...neededOf(ship),...rolesOf(ship).flatMap(r=>r.skills||[])].map(x=>String(x).toLowerCase());
    const hits=mineSkills.filter(s=>roleSkills.some(r=>r.includes(s)||s.includes(r)));
    const interests=(ship.interests||[]).filter(x=>(state.profile.interests||[]).includes(x)).length;
    const rolePart=roleSkills.length?Math.round(hits.length/roleSkills.length*65):15;
    const score=Math.min(98,Math.max(12,rolePart+Math.min(25,interests*8)+(hits.length?10:0)));
    return {score,hits};
  };
  const toast=(msg)=>{
    const node=document.getElementById("toast");
    if(node){node.textContent=msg;node.classList.add("show");setTimeout(()=>node.classList.remove("show"),2600);}
  };
  async function safeQuery(query,label){
    const {data,error}=await query;
    if(error){console.warn("Ship Swap "+label+" failed:",error.message);state.loadError=state.loadError||label+" could not be loaded.";return [];}
    return data||[];
  }
async function loadData(){
    if(!db)throw new Error("The shared database client did not load. Refresh the page.");
    const auth=await db.auth.getUser();
    if(auth.error||!auth.data.user)throw new Error("Please sign in to open your Ship Swap workspace.");
    state.user=auth.data.user;state.uid=auth.data.user.id;state.loadError="";
    let profileResult=await db.from("profiles").select("*").eq("id",state.uid).maybeSingle();
    if(profileResult.error)throw profileResult.error;
    if(!profileResult.data){
      const created=await db.from("profiles").upsert({
        id:state.uid,display_name:state.user.user_metadata&&state.user.user_metadata.display_name||"",
        onboarding_completed:false
      },{onConflict:"id"}).select("*").single();
      if(created.error)throw created.error;
      profileResult={data:created.data,error:null};
    }
    state.profile=profileResult.data;
    const [ships,people,saved,requests,members,conversations,notifications]=await Promise.all([
      safeQuery(db.from("ships").select("*").order("created_at",{ascending:false}).limit(150),"Ships"),
      safeQuery(db.from("profiles").select("*").eq("onboarding_completed",true).limit(200),"People"),
      safeQuery(db.from("saved_ships").select("ship_id").eq("user_id",state.uid),"Saved Ships"),
      safeQuery(db.from("join_requests").select("*").order("created_at",{ascending:false}).limit(250),"Requests"),
      safeQuery(db.from("ship_members").select("*").eq("user_id",state.uid),"Crew membership"),
      safeQuery(db.from("conversations").select("*").order("updated_at",{ascending:false}).limit(100),"Conversations"),
      safeQuery(db.from("notifications").select("*").order("created_at",{ascending:false}).limit(40),"Notifications")
    ]);
    const myProfile=state.profile;
    state.people=people.filter(p=>p.id!==state.uid);
    if(myProfile&&!state.people.some(p=>p.id===state.uid))state.people.push(myProfile);
    state.ships=ships;
    state.saved=saved.map(x=>x.ship_id);
    state.requests=requests;
    state.members=members;
    state.conversations=conversations;
    state.notifications=notifications;
    const myShipIds=[...new Set([
      ...state.ships.filter(s=>mine(s)).map(s=>s.id),
      ...state.members.map(m=>m.ship_id)
    ])];
    state.workTasks=myShipIds.length?await safeQuery(
      db.from("ship_tasks").select("*").in("ship_id",myShipIds).eq("assignee_id",state.uid).order("updated_at",{ascending:false}).limit(150),
      "My work"
    ):[];

  }
  function shell(){
    const active=state.page;
    const links=pageNames.map(([id,icon,label])=>'<button class="ws-nav-item '+(active===id?"is-active":"")+'" type="button" data-ws-page="'+id+'"><span>'+icon+'</span>'+label+(id==="notifications"&&state.notifications.some(n=>!n.read)?'<i class="ws-nav-count">'+state.notifications.filter(n=>!n.read).length+'</i>':"")+'</button>').join("");
    const name=state.profile&&state.profile.display_name||"Builder";
    const avatar=state.profile&&state.profile.avatar_url;
    const profileInitial=esc(name.trim().charAt(0).toUpperCase()||"S");
    root().innerHTML=[
      '<div class="ws-topbar"><a href="#" class="ws-brand" data-ws-page="dashboard"><span class="ws-brand-mark">⚓</span><span>ship<span>swap</span></span></a>',
      '<div class="ws-topbar-center"><span class="ws-status-dot"></span> ONE COMMUNITY · ONE SHARED WORKSPACE</div>',
      '<div class="ws-top-actions"><a class="ws-alt-link" href="'+esc("https://id-preview--482e2033-264a-4586-aac8-e1f46e9dc5dc.lovable.app")+'" target="_blank" rel="noopener noreferrer">Open Shipmates & Ideas ↗</a><button type="button" class="ws-avatar" data-ws-page="profile">'+(avatar?'<img src="'+esc(avatar)+'" alt="">':profileInitial)+'</button></div></div>',
      '<div class="ws-layout"><aside class="ws-sidebar"><div class="ws-side-caption">YOUR SHIP SWAP</div>'+links+'<div class="ws-side-bottom"><div class="ws-side-help"><b>Build at your pace.</b><p>Learning is a contribution, too.</p></div><button class="ws-nav-item ws-signout" type="button" data-ws-action="signout"><span>↗</span>Sign out</button></div></aside>',
      '<main class="ws-main"><div class="ws-content-head"><div><p class="ws-kicker">YOUR SHIP SWAP SPACE</p><h1>'+esc(pageNames.find(x=>x[0]===active)?.[2]||"Dashboard")+'</h1></div><div class="ws-head-actions"><button type="button" class="ws-button ws-button-primary" data-ws-action="create-ship">＋ Create a Ship</button></div></div>',
      state.loadError?'<div class="ws-alert">'+esc(state.loadError)+' Some sections may be incomplete.</div>':"",
      '<div class="ws-safety"><span>✳</span><div><b>A friendly space for ages 10 and up.</b> Keep personal details private, be respectful, and ask a parent or trusted adult for help with online accounts and collaboration.</div></div>',
      '<div id="ws-page-content">'+pageContent()+'</div></main></div>',
      '<div class="ws-modal" id="ws-modal" hidden><div class="ws-modal-backdrop" data-ws-action="close-modal"></div><section class="ws-modal-card" role="dialog" aria-modal="true"><button class="ws-modal-close" data-ws-action="close-modal" aria-label="Close">×</button><div id="ws-modal-content"></div></section></div>'
    ].join("");
  }
  function stat(value,label,icon,tone){
    return '<article class="ws-stat ws-tone-'+tone+'"><span class="ws-stat-icon">'+icon+'</span><strong>'+esc(value)+'</strong><small>'+esc(label)+'</small></article>';
  }
  function progress(value){
    const v=Math.max(0,Math.min(100,Number(value)||0));
    return '<div class="ws-progress"><span style="width:'+v+'%"></span></div>';
  }
  function shipCard(ship,opts){
    opts=opts||{};
    const s=scoreShip(ship);
    const roles=neededOf(ship).slice(0,4);
    const saved=state.saved.includes(ship.id);
    return '<article class="ws-ship-card"><div class="ws-card-top"><span class="ws-tag">'+esc(ship.category||"Project")+'</span><button class="ws-save '+(saved?"is-saved":"")+'" type="button" data-ws-action="save" data-id="'+esc(ship.id)+'" aria-label="'+(saved?"Unsave":"Save")+' Ship">'+(saved?"♥":"♡")+'</button></div><h3>'+esc(ship.title)+'</h3><p class="ws-card-tagline">'+esc(ship.tagline||"An idea looking for the right crew.")+'</p><p class="ws-card-description">'+esc(ship.description||ship.vision||"The Team Head will share more about this project.")+'</p><div class="ws-chip-row">'+roles.map(r=>'<span class="ws-chip">'+esc(r)+'</span>').join("")+'</div><div class="ws-progress-label"><span>'+esc(ship.stage||"Idea")+'</span><b>'+Math.round(Number(ship.progress)||0)+'%</b></div>'+progress(ship.progress)+'<div class="ws-card-footer"><span>◉ '+esc(String(ship.team_size_target||4))+' crew target</span><span>✦ '+s.score+'% skill fit</span></div><div class="ws-card-actions"><button type="button" class="ws-button ws-button-primary" data-ws-open-ship="'+esc(ship.id)+'">View Ship ↗</button><span class="ws-owner-name">By '+esc(ownerName(ship.created_by))+'</span></div></article>';
  }
  function pageContent(){
    if(state.page==="dashboard")return dashboardPage();
    if(state.page==="opportunities")return opportunitiesPage();
    if(state.page==="explore")return explorePage();
    if(state.page==="match")return matchPage();
    if(state.page==="people")return peoplePage();
    if(state.page==="skillswap")return skillSwapPage();
    if(state.page==="my-ships")return myShipsPage();
    if(state.page==="my-work")return myWorkPage();
    if(state.page==="saved")return savedPage();
    if(state.page==="requests")return requestsPage();
    if(state.page==="messages")return messagesPage();
    if(state.page==="profile")return profilePage();
    if(state.page==="notifications")return notificationsPage();
    return settingsPage();
  }
function dashboardPage(){
    const name=state.profile&&state.profile.display_name||"Builder";
    const joined=myShips();
    const owned=state.ships.filter(mine);
    const sent=state.requests.filter(r=>r.user_id===state.uid);
    const received=state.requests.filter(r=>r.user_id!==state.uid&&owned.some(s=>s.id===r.ship_id)&&r.status==="pending");
    const completion=profileCompletion();
    const completed=(state.workTasks||[]).filter(t=>t.status==="done");
    const activeTasks=(state.workTasks||[]).filter(t=>t.status!=="done");
    const picks=liveShips().filter(s=>!mine(s)&&s.looking_for_crew!==false).map(s=>({s,score:scoreShip(s).score})).sort((a,b)=>b.score-a.score).slice(0,3);
    const myTasks=activeTasks.slice(0,4).map(t=>{
      const ship=state.ships.find(s=>s.id===t.ship_id);
      return '<button class="ws-next-task" data-ws-open-ship="'+esc(t.ship_id)+'"><span class="ws-task-dot"></span><span><b>'+esc(t.title)+'</b><small>'+esc(ship&&ship.title||"Your Ship")+'</small></span><span class="ws-task-status">'+esc(t.status==="in_progress"?"In progress":"To do")+'</span></button>';
    }).join("");
    const recent=completed.slice(0,3).map(t=>{
      const ship=state.ships.find(s=>s.id===t.ship_id);
      return '<div class="ws-mini-activity"><span class="ws-done-mark">✓</span><span><b>'+esc(t.title)+'</b><small>'+esc(ship&&ship.title||"Ship")+' · Completed</small></span></div>';
    }).join("");
    return [
      '<section class="ws-welcome"><div><p class="ws-kicker">GOOD TO HAVE YOU ABOARD</p><h2>Welcome, '+esc(name.split(/\s+/)[0])+' <span>✦</span></h2><p>Your skills, interests and ideas all have a place here. Start with one small contribution and build momentum with your crew.</p><div class="ws-welcome-actions"><button class="ws-button ws-button-light" data-ws-page="opportunities">Find a Ship ↗</button><button class="ws-text-link" data-ws-action="create-ship">I have an idea to share</button></div></div><div class="ws-welcome-art" aria-hidden="true"><div class="ws-orbit ws-orbit-one"></div><div class="ws-orbit ws-orbit-two"></div><div class="ws-boat">⚓</div><span class="ws-art-star star-a">✦</span><span class="ws-art-star star-b">✳</span></div></section>',
      '<div class="ws-stats-grid">'+stat(owned.length,"Ships you lead","⚓","blue")+stat(joined.length,"Crews you are part of","♧","pink")+stat(sent.length,"Requests sent","↗","violet")+stat(received.length,"Requests to review","✉","yellow")+stat(completed.length,"Tasks completed","✓","green")+'</div>',
      '<div class="ws-section-heading"><div><p class="ws-kicker">YOUR NEXT STEP</p><h2>Ships that may fit you</h2></div><button class="ws-text-link" data-ws-page="opportunities">See all opportunities ↗</button></div>',
      picks.length?'<div class="ws-card-grid">'+picks.map(x=>shipCard(x.s)).join("")+'</div>':'<div class="ws-empty"><span>✦</span><h3>Your crew starts with one idea.</h3><p>There are no public Ships to recommend yet. Create a Ship or check back as more builders join.</p><button class="ws-button ws-button-primary" data-ws-action="create-ship">Create your first Ship</button></div>',
      '<div class="ws-dashboard-lower"><section class="ws-panel"><div class="ws-section-heading"><div><p class="ws-kicker">YOUR WORK QUEUE</p><h2>Next actions</h2></div><button class="ws-text-link" data-ws-page="my-work">Open My Work ↗</button></div>'+(myTasks||'<p class="ws-empty-inline">Nothing assigned to you yet. Open a Ship workspace to pick up a task.</p>')+'</section><section class="ws-panel"><div class="ws-section-heading"><div><p class="ws-kicker">PROOF OF WORK</p><h2>Recent contributions</h2></div><button class="ws-text-link" data-ws-page="profile">View profile ↗</button></div>'+(recent||'<p class="ws-empty-inline">Completed tasks assigned to you will build your contribution trail here.</p>')+'</section></div>',
      '<div class="ws-dashboard-lower"><section class="ws-panel"><div class="ws-section-heading"><div><p class="ws-kicker">PROFILE PROGRESS</p><h2>Your Builder Profile</h2></div><strong>'+completion+'%</strong></div>'+progress(completion)+'<p>Keep your skills, interests and availability up to date so your crew matches make sense.</p><button class="ws-text-link" data-ws-page="profile">Update profile ↗</button></section><section class="ws-panel ws-panel-accent"><p class="ws-kicker">ONE SHARED COMMUNITY</p><h2>Same account. Same Ships. Same work.</h2><p>Your GitHub website and Shipmates & Ideas read and update the same Ship Swap records.</p><a class="ws-text-link" href="https://id-preview--482e2033-264a-4586-aac8-e1f46e9dc5dc.lovable.app" target="_blank" rel="noopener noreferrer">Open Shipmates & Ideas ↗</a></section></div>'
    ].join("");
  }
  function searchBox(placeholder){
    return '<label class="ws-search"><span>⌕</span><input type="search" data-ws-search placeholder="'+esc(placeholder)+'" value="'+esc(state.search)+'"></label>';
  }
  function filterShips(list){
    const q=state.search.trim().toLowerCase();
    return list.filter(s=>{
      const text=[s.title,s.tagline,s.description,s.category,...neededOf(s),...(s.interests||[])].join(" ").toLowerCase();
      return (!q||text.includes(q))&&(!state.category||s.category===state.category)&&(!state.stageFilter||String(s.stage||"").toLowerCase()===state.stageFilter.toLowerCase());
    });
  }
  function opportunitiesPage(){
    const ships=filterShips(liveShips().filter(s=>!mine(s))).map(s=>({s,score:scoreShip(s).score})).sort((a,b)=>b.score-a.score);
    const categories=[...new Set(liveShips().map(s=>s.category).filter(Boolean))].sort();
    return ['<section class="ws-page-intro"><div><p class="ws-kicker">FIND YOUR NEXT CREW</p><h2>Opportunities</h2><p>Explore real Ships, understand what the crew needs, and talk to the Team Head before asking to join.</p></div><span class="ws-count-pill">'+ships.length+' open Ships</span></section>',
      '<div class="ws-filter-row">'+searchBox("Search projects, roles or interests…")+'<select class="ws-select" data-ws-category><option value="">All categories</option>'+categories.map(c=>'<option '+(state.category===c?"selected":"")+'>'+esc(c)+'</option>').join("")+'</select><select class="ws-select" data-ws-stage><option value="">All stages</option>'+[...new Set(liveShips().map(s=>s.stage).filter(Boolean))].map(v=>'<option value="'+esc(v)+'" '+(state.stageFilter===v?"selected":"")+'>'+esc(v)+'</option>').join("")+'</select><button class="ws-button ws-button-soft" data-ws-page="requests">My requests</button></div>',
      ships.length?'<div class="ws-card-grid">'+ships.map(x=>shipCard(x.s)).join("")+'</div>':'<div class="ws-empty"><span>⌕</span><h3>No matching Ships yet</h3><p>Try another search or create a Ship of your own.</p><button class="ws-button ws-button-primary" data-ws-action="create-ship">Create a Ship</button></div>',
      '<div class="ws-footnote">All listings shown here are real Ships from member accounts. Example concepts on the public landing page are clearly labelled as examples.</div>'].join("");
  }
  function explorePage(){
    const ships=filterShips(state.ships.filter(s=>s.status!=="archived"||mine(s)));
    return ['<section class="ws-page-intro"><div><p class="ws-kicker">OPEN WATERS</p><h2>Explore Ships</h2><p>Browse real member projects at every stage, from first idea to launch.</p></div><span class="ws-count-pill">'+ships.length+' projects</span></section><div class="ws-filter-row">'+searchBox("Search real Ships…")+'</div>',
      ships.length?'<div class="ws-card-grid">'+ships.map(s=>shipCard(s)).join("")+'</div>':'<div class="ws-empty"><span>⚓</span><h3>The harbor is quiet for now</h3><p>When members publish public Ships, they will appear here.</p></div>'].join("");
  }
  function matchPage(){
    const picks=liveShips().filter(s=>!mine(s)).map(s=>({ship:s,...scoreShip(s)})).sort((a,b)=>b.score-a.score);
    return ['<section class="ws-page-intro"><div><p class="ws-kicker">COMPLEMENTARY SKILLS, NOT POPULARITY</p><h2>Your skill matches</h2><p>These transparent suggestions compare your listed skills and interests with real project needs. They are skill-based recommendations, not a human-reviewed or AI guarantee.</p></div></section>',
      picks.length?'<div class="ws-match-list">'+picks.map(x=>'<article class="ws-match-card"><div><span class="ws-match-percent">'+x.score+'% fit</span><h3>'+esc(x.ship.title)+'</h3><p>'+esc(x.ship.tagline||x.ship.description||"A project looking for its crew.")+'</p><small>'+esc(x.hits.length?("Possible skill fit: "+x.hits.join(", ")):"A chance to learn a new skill and explore a shared interest.")+'</small></div><button class="ws-button ws-button-primary" data-ws-open-ship="'+esc(x.ship.id)+'">Explore Ship ↗</button></article>').join("")+'</div>':'<div class="ws-empty"><span>✧</span><h3>No matches yet</h3><p>Add more skills and interests to your profile or check back when new Ships arrive.</p><button class="ws-button ws-button-primary" data-ws-page="profile">Update skills</button></div>'].join("");
  }
  function peoplePage(){
    const q=state.search.trim().toLowerCase();
    const people=state.people.filter(p=>p.id!==state.uid).filter(p=>{
      const names=(Array.isArray(p.skills)?p.skills.map(s=>s.name):[]).concat(p.interests||[],p.display_name||"",p.headline||"").join(" ").toLowerCase();
      return [!q||names.includes(q)].join("");
    });
    return '<section class="ws-page-intro"><div><p class="ws-kicker">REAL MEMBERS ONLY</p><h2>Meet the people</h2><p>Find collaborators by interests and skills. We do not fill this directory with fictional user profiles.</p></div><span class="ws-count-pill">'+people.length+' members</span></section><div class="ws-filter-row">'+searchBox("Search people or skills…")+'</div>',
      people.length?'<div class="ws-people-grid">'+people.map(p=>'<article class="ws-person-card"><div class="ws-person-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc((p.display_name||"M").trim().charAt(0).toUpperCase()))+'</div><h3>'+esc(p.display_name||"Ship Swap member")+'</h3><p>'+esc(p.headline||((p.identities||[]).slice(0,2).join(" · ")||"Builder"))+'</p><div class="ws-chip-row">'+(Array.isArray(p.skills)?p.skills.slice(0,5).map(s=>'<span class="ws-chip">'+esc(s.name)+'</span>').join(""):"")+'</div><small>Interests: '+esc((p.interests||[]).slice(0,3).join(", ")||"Not listed")+'</small></article>').join("")+'</div>':'<div class="ws-empty"><span>♧</span><h3>No matching members yet</h3><p>Try a different search, or return as more people complete their profiles.</p></div>';
  }
  function skillSwapPage(){
    const my=new Set(skillNames().map(x=>x.toLowerCase()));
    const rows=state.people.filter(p=>p.id!==state.uid).map(p=>{
      const theirs=Array.isArray(p.skills)?p.skills:[];
      const offer=theirs.filter(s=>s.name&&!my.has(s.name.toLowerCase()));
      return [{p,offer}].join("");
    }).filter(x=>x.offer.length).sort((a,b)=>b.offer.length-a.offer.length);
    return '<section class="ws-page-intro"><div><p class="ws-kicker">CONTRIBUTION IS THE CURRENCY</p><h2>SkillSwap</h2><p>Bring something you know, learn something new, and let the value flow both ways.</p></div></section>',
      rows.length?'<div class="ws-people-grid">'+rows.map(x=>'<article class="ws-person-card"><div class="ws-person-avatar">'+esc((x.p.display_name||"M").trim().charAt(0).toUpperCase())+'</div><h3>'+esc(x.p.display_name||"Member")+'</h3><p>'+esc(x.p.headline||"Ship Swap builder")+'</p><small>Could help you learn</small><div class="ws-chip-row">'+x.offer.slice(0,7).map(s=>'<span class="ws-chip ws-chip-pink">'+esc(s.name)+'</span>').join("")+'</div></article>').join("")+'</div>':'<div class="ws-empty"><span>⇄</span><h3>Complementary skills will show here</h3><p>As more members join and complete their profiles, we will suggest skills you could learn from each other.</p></div>';
  }
function myShipsPage(){
    const list=myShips();
    const owned=list.filter(s=>mine(s));
    const joined=list.filter(s=>!mine(s));
    const card=(ship)=>'<article class="ws-fleet-card"><div class="ws-fleet-top"><span class="ws-tag">'+esc(ship.category||"Project")+'</span><span class="ws-fleet-stage">'+esc(ship.stage||"Idea")+'</span></div><h3>'+esc(ship.title)+'</h3><p>'+esc(ship.tagline||ship.description||"A Ship in your fleet.")+'</p><div class="ws-progress-label"><span>PROJECT PROGRESS</span><b>'+Math.round(Number(ship.progress)||0)+'%</b></div>'+progress(ship.progress)+'<div class="ws-fleet-actions"><button class="ws-button ws-button-primary" data-ws-open-ship="'+esc(ship.id)+'">Open workspace ↗</button><span>'+esc(mine(ship)?"Team Head":"Crew member")+'</span></div></article>';
    return [
      '<section class="ws-page-intro"><div><p class="ws-kicker">YOUR PROJECT FLEET</p><h2>My Ships</h2><p>Manage the projects you lead and follow the crews you have joined.</p></div><button class="ws-button ws-button-primary" data-ws-action="create-ship">＋ Create a Ship</button></section>',
      '<div class="ws-fleet-summary"><div><b>'+owned.length+'</b><span>Ships you lead</span></div><div><b>'+joined.length+'</b><span>Crews you joined</span></div><div><b>'+list.length+'</b><span>Total in your fleet</span></div></div>',
      '<div class="ws-section-heading"><div><p class="ws-kicker">YOUR IDEAS, YOUR DIRECTION</p><h2>Ships you lead</h2></div></div>',
      owned.length?'<div class="ws-fleet-grid">'+owned.map(card).join("")+'</div>':'<div class="ws-empty"><span>⚓</span><h3>Your first Ship starts here</h3><p>Share an idea, set a goal, and invite people with skills that complement yours.</p><button class="ws-button ws-button-primary" data-ws-action="create-ship">Create your first Ship</button></div>',
      '<div class="ws-section-heading"><div><p class="ws-kicker">BUILD WITH OTHER PEOPLE</p><h2>Crews you joined</h2></div></div>',
      joined.length?'<div class="ws-fleet-grid">'+joined.map(card).join("")+'</div>':'<div class="ws-empty ws-empty-compact"><span>♧</span><h3>No joined crews yet</h3><p>Explore opportunities and talk to a Team Head before sending an interest request.</p><button class="ws-button ws-button-soft" data-ws-page="opportunities">Find a crew ↗</button></div>'
    ].join("");
  }
  function myWorkPage(){
    const tasks=state.workTasks||[];
    const groups=[["todo","To do"],["in_progress","In progress"],["done","Completed"]];
    const counts=groups.map(([id,label])=>({id,label,rows:tasks.filter(t=>(t.status||"todo")===id)}));
    return [
      '<section class="ws-page-intro"><div><p class="ws-kicker">YOUR PERSONAL BUILD QUEUE</p><h2>My Work</h2><p>Tasks assigned to you across the Ships you lead or have joined. Completing work here adds to your proof-of-work profile.</p></div><span class="ws-count-pill">'+tasks.length+' assigned tasks</span></section>',
      '<div class="ws-my-work-stats">'+counts.map(x=>'<div><b>'+x.rows.length+'</b><span>'+x.label+'</span></div>').join("")+'</div>',
      '<div class="ws-my-work-columns">'+counts.map(group=>'<section class="ws-my-work-column"><div class="ws-my-work-head"><h3>'+group.label+'</h3><span>'+group.rows.length+'</span></div>'+(group.rows.length?group.rows.map(task=>{
        const ship=state.ships.find(s=>s.id===task.ship_id);
        return '<article class="ws-my-work-card"><b>'+esc(task.title)+'</b><small>'+esc(ship&&ship.title||"Ship")+'</small><div class="ws-my-work-card-actions"><label class="ws-my-work-status-label">Status<select aria-label="Update task status" data-ws-mywork-status="'+esc(task.id)+'">'+groups.map(([id,name])=>'<option value="'+id+'" '+((task.status||"todo")===id?"selected":"")+'>'+name+'</option>').join("")+'</select></label><button type="button" class="ws-text-link" data-ws-open-ship="'+esc(task.ship_id)+'">Open workspace ↗</button></div></article>';
      }).join(""):'<p class="ws-empty-inline">No tasks in this column.</p>')+'</section>').join("")+'</div>',
      '<div class="ws-footnote">Your work list is built from the shared Ship tasks table. Only tasks assigned to your account appear here.</div>'
    ].join("");
  }
  function savedPage(){
    const list=state.ships.filter(s=>state.saved.includes(s.id));
    return '<section class="ws-page-intro"><div><p class="ws-kicker">KEEP YOUR SHORTLIST</p><h2>Saved Ships</h2><p>Projects you bookmarked to explore later.</p></div><span class="ws-count-pill">'+list.length+' saved</span></section>'+
      (list.length?'<div class="ws-card-grid">'+list.map(s=>shipCard(s)).join("")+'</div>':'<div class="ws-empty"><span>♡</span><h3>No saved Ships yet</h3><p>Save projects from Opportunities or Explore and they will appear here.</p><button class="ws-button ws-button-primary" data-ws-page="explore">Explore Ships</button></div>');
  }
  function requestsPage(){
    const owned=state.ships.filter(mine).map(s=>s.id);
    const incoming=state.requests.filter(r=>owned.includes(r.ship_id)&&r.user_id!==state.uid);
    const outgoing=state.requests.filter(r=>r.user_id===state.uid);
    const list=state.requestTab==="incoming"?incoming:outgoing;
    return ['<section class="ws-page-intro"><div><p class="ws-kicker">A DELIBERATE WAY TO JOIN</p><h2>Interest requests</h2><p>Talk first, send interest, then wait for the Team Head to decide. Nobody is added automatically.</p></div></section><div class="ws-tabs"><button class="'+(state.requestTab==="incoming"?"active":"")+'" data-ws-tab="incoming">Requests to review ('+incoming.length+')</button><button class="'+(state.requestTab==="outgoing"?"active":"")+'" data-ws-tab="outgoing">Requests sent ('+outgoing.length+')</button></div>',
      list.length?'<div class="ws-request-list">'+list.map(r=>{
        const ship=state.ships.find(s=>s.id===r.ship_id);
        const person=state.people.find(p=>p.id===r.user_id);
        return '<article class="ws-request-card"><div><p class="ws-kicker">'+(state.requestTab==="incoming"?"FROM "+esc(person&&person.display_name||"A member"):"TO "+esc(ship&&ship.title||"a Ship"))+'</p><h3>'+esc(ship&&ship.title||"Ship request")+'</h3><p>'+esc(r.message||r.contribution||"No note included.")+'</p><small>Role: '+esc(r.role||"Flexible contributor")+' · Status: '+esc(r.status||"pending")+'</small></div>'+(state.requestTab==="incoming"&&r.status==="pending"?'<div class="ws-request-actions"><button class="ws-button ws-button-primary" data-ws-action="respond" data-id="'+esc(r.id)+'" data-status="accepted">Accept</button><button class="ws-button ws-button-soft" data-ws-action="respond" data-id="'+esc(r.id)+'" data-status="declined">Decline</button></div>':"")+'</article>';
      }).join("")+'</div>':'<div class="ws-empty"><span>✉</span><h3>No requests here yet</h3><p>New interest requests will appear here when someone wants to join a Ship you lead.</p></div>'].join("");
  }
  function messagesPage(){
    const selected=state.conversations.find(c=>c.id===state.activeConversation);
    const counterpart=(c)=>c.member_id===state.uid?c.owner_id:c.member_id;
    const list=state.conversations.map(c=>{
      const ship=state.ships.find(s=>s.id===c.ship_id);
      const person=state.people.find(p=>p.id===counterpart(c));
      return ['<button class="ws-conversation '+(selected&&selected.id===c.id?"active":"")+'" data-ws-conversation="'+esc(c.id)+'"><b>'+esc(person&&person.display_name||"Ship Swap member")+'</b><small>'+esc(ship&&ship.title||"Ship conversation")+'</small></button>'].join("");
    }).join("");
    let thread='<div class="ws-empty"><span>▤</span><h3>Your conversations live here</h3><p>Open a Ship and choose “Talk to the Team Head” to start a conversation.</p></div>';
    if(selected){
      thread='<div class="ws-thread"><div class="ws-thread-head"><div><b>'+esc(ownerName(counterpart(selected)))+'</b><small>'+esc((state.ships.find(s=>s.id===selected.ship_id)||{}).title||"Ship conversation")+'</small></div><button class="ws-text-link" data-ws-action="refresh-messages">Refresh ↻</button></div><div class="ws-thread-messages">'+(state.messages.length?state.messages.map(m=>'<div class="ws-message '+(m.sender_id===state.uid?"mine":"")+'">'+esc(m.body)+'<small>'+(m.sender_id===state.uid?"You":"Member")+' · '+esc(new Date(m.created_at).toLocaleString())+'</small></div>').join(""):'<p class="ws-empty-inline">No messages yet. Say hello.</p>')+'</div><form class="ws-compose" data-ws-form="message"><textarea name="body" maxlength="4000" placeholder="Write a helpful message…" required></textarea><button class="ws-button ws-button-primary">Send message ↗</button></form></div>';
    }
    return '<section class="ws-page-intro"><div><p class="ws-kicker">TALK BEFORE YOU JOIN</p><h2>Messages</h2><p>Conversations are linked to real Ships and member accounts.</p></div></section><div class="ws-messages-layout"><aside class="ws-conversation-list">'+(list||'<p class="ws-empty-inline">No conversations yet.</p>')+'</aside><section>'+thread+'</section></div>';
  }
function profilePage(){
    const p=state.profile||{};
    const completed=(state.workTasks||[]).filter(t=>t.status==="done");
    const active=(state.workTasks||[]).filter(t=>t.status!=="done");
    const contributionCards=completed.slice(0,12).map(t=>{
      const ship=state.ships.find(s=>s.id===t.ship_id);
      return '<article class="ws-contribution-item"><span class="ws-contribution-check">✓</span><div><b>'+esc(t.title)+'</b><small>'+esc(ship&&ship.title||"Ship")+' · Completed task</small></div><span class="ws-contribution-date">'+esc(new Date(t.updated_at||t.created_at).toLocaleDateString())+'</span></article>';
    }).join("");
    return [
      '<section class="ws-page-intro"><div><p class="ws-kicker">PROOF OF WORK, NOT POPULARITY</p><h2>Your Builder Profile</h2><p>Show the skills you bring, what you are learning, and the completed work assigned to you.</p></div><button class="ws-button ws-button-soft" data-ws-action="edit-onboarding">Edit full profile</button></section>',
      '<div class="ws-profile-hero"><div class="ws-profile-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc((p.display_name||"S").trim().charAt(0).toUpperCase()))+'</div><div><h3>'+esc(p.display_name||"Ship Swap builder")+'</h3><p>'+esc(p.headline||"Curious builder · Ship Swap")+'</p><span>'+esc((p.identities||[]).join(" · ")||"Your builder journey starts here")+'</span></div><div class="ws-profile-work-count"><b>'+completed.length+'</b><small>completed tasks</small></div></div>',
      '<form class="ws-panel ws-profile-form" data-ws-form="profile"><label>Display name<input name="display_name" maxlength="80" value="'+esc(p.display_name||"")+'" required></label><label>Headline<input name="headline" maxlength="120" value="'+esc(p.headline||"")+'" placeholder="A short introduction"></label><p class="ws-form-note">Your completed Builder Profile can appear in the signed-in People directory. Only share skills and interests—never add your phone number, home address, school or private contact details.</p><button class="ws-button ws-button-primary">Save profile</button></form>',
      '<div class="ws-profile-grid"><section class="ws-panel"><h3>Identity</h3><div class="ws-chip-row">'+(p.identities||[]).map(x=>'<span class="ws-chip">'+esc(x)+'</span>').join("")+'</div></section><section class="ws-panel"><h3>Skills</h3><div class="ws-chip-row">'+skillRows().map(x=>'<span class="ws-chip">'+esc(x.name)+' · '+esc(x.confidence||"Learning")+'</span>').join("")+'</div></section><section class="ws-panel"><h3>Interests</h3><div class="ws-chip-row">'+(p.interests||[]).map(x=>'<span class="ws-chip ws-chip-pink">'+esc(x)+'</span>').join("")+'</div></section><section class="ws-panel"><h3>Your rhythm</h3><p>'+esc(p.availability||"Not added")+' · '+esc((p.times||[]).join(", ")||"Flexible")+' · '+esc(p.collab_style||"Not added")+'</p></section></div>',
      '<section class="ws-panel ws-contribution-panel"><div class="ws-section-heading"><div><p class="ws-kicker">YOUR CONTRIBUTION TRAIL</p><h2>Work you have completed</h2></div><span class="ws-count-pill">'+completed.length+' done</span></div>'+(contributionCards||'<div class="ws-empty-inline">Completed tasks assigned to you will appear here. Pick up a task in a crew workspace to start building your trail.</div>')+'</section>',
      '<section class="ws-panel ws-profile-active"><div class="ws-section-heading"><div><p class="ws-kicker">KEEP YOUR MOMENTUM</p><h2>Tasks still in progress</h2></div><button class="ws-text-link" data-ws-page="my-work">Open My Work ↗</button></div><p>'+active.length+' assigned tasks are still open.</p></section>'
    ].join("");
  }
  function notificationsPage(){
    return ['<section class="ws-page-intro"><div><p class="ws-kicker">WHAT IS HAPPENING</p><h2>Notifications</h2><p>Updates about conversations, requests and crew activity.</p></div><button class="ws-button ws-button-soft" data-ws-action="mark-notifications">Mark all as read</button></section>',
      state.notifications.length?'<div class="ws-notification-list">'+state.notifications.map(n=>'<article class="ws-notification '+(n.read?"":"unread")+'"><span>✦</span><div><b>'+esc(n.title)+'</b><p>'+esc(n.body||"")+'</p><small>'+esc(new Date(n.created_at).toLocaleString())+'</small></div></article>').join("")+'</div>':'<div class="ws-empty"><span>♢</span><h3>Nothing new</h3><p>Notifications will show up when your Ships and conversations get moving.</p></div>'].join("");
  }
  function settingsPage(){
    return '<section class="ws-page-intro"><div><p class="ws-kicker">YOUR ACCOUNT, YOUR CHOICES</p><h2>Settings & safety</h2><p>Ship Swap is designed for curious beginners and experienced makers, ages 10 and up.</p></div></section><div class="ws-settings-grid"><section class="ws-panel"><h3>Privacy basics</h3><ul><li>Do not add your home address, phone number, school, passwords or private contact details to your profile or Ship.</li><li>Keep project discussions kind, constructive and focused on the work.</li><li>Ask a parent or trusted adult for help with online accounts and collaboration, especially if you are under 13.</li></ul></section><section class="ws-panel"><h3>Shared Ship Swap account</h3><p>This GitHub Pages website and Shipmates & Ideas use the same member and project database. You may need to sign in again when switching between the two websites.</p><a class="ws-text-link" href="https://id-preview--482e2033-264a-4586-aac8-e1f46e9dc5dc.lovable.app" target="_blank" rel="noopener noreferrer">Open Shipmates & Ideas ↗</a></section><section class="ws-panel"><h3>Session</h3><p>Sign out of this browser when you are finished on a shared device.</p><button class="ws-button ws-button-soft" data-ws-action="signout">Sign out</button></section></div>';
  }
  function profileCompletion(){
    const p=state.profile||{};
    const checks=[!!p.display_name,!!p.headline,(p.identities||[]).length>0,skillRows().length>0,(p.goals||[]).length>0,(p.interests||[]).length>0,!!p.availability,!!p.collab_style];
    return Math.round(checks.filter(Boolean).length/checks.length*100);
  }
  async function render(){
    if(!root())return;
    shell();
  }
  async function refresh(){
    await loadData();
    await render();
  }
  function setPage(page){
    state.page=page;state.search="";state.category="";state.stageFilter="";
    render();
    if(page==="messages"&&state.activeConversation)loadMessages(state.activeConversation);
  }
  async function openModal(markup){
    const modal=document.getElementById("ws-modal");
    if(!modal)return;
    document.getElementById("ws-modal-content").innerHTML=markup;
    modal.hidden=false;document.body.style.overflow="hidden";
  }
  function closeModal(){
    const modal=document.getElementById("ws-modal");
    if(modal)modal.hidden=true;
    document.body.style.overflow="";
    state.activeShip=null;
  }
  function createShipModal(){
    openModal('<p class="ws-kicker">START WITH THE IDEA</p><h2>Create a Ship</h2><p>Explain what you want to make, the people you hope to help, and the roles where a teammate could contribute.</p><form class="ws-create-form" data-ws-form="create-ship"><label>Ship name<input name="title" maxlength="80" minlength="3" required placeholder="e.g. StudySidekick"></label><label>One-line idea<input name="tagline" maxlength="140" required placeholder="What are you trying to make?"></label><label>Project description<textarea name="description" minlength="20" maxlength="4000" required placeholder="What will it do, who could it help, and what would a good first version look like?"></textarea></label><div class="ws-form-grid"><label>Category<select name="category"><option>Technology</option><option>Creative</option><option>Education</option><option>Games</option><option>Social impact</option><option>Business</option><option>Other</option></select></label><label>Stage<select name="stage"><option value="idea">Idea</option><option value="planning">Planning</option><option value="building">Building</option></select></label><label>Weekly time<select name="time_commitment"><option>1–3 hrs/week</option><option selected>3–7 hrs/week</option><option>7–15 hrs/week</option><option>15+ hrs/week</option><option>Flexible</option></select></label><label>Crew size<select name="team_size_target"><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option><option>8</option><option>10</option></select></label></div><label>Interests (comma-separated)<input name="interests" placeholder="Apps, AI, Education"></label><label>Roles you need (one per line)<textarea name="roles" required placeholder="Frontend developer&#10;UI designer&#10;Researcher"></textarea></label><button class="ws-button ws-button-primary">Publish Ship ↗</button><p class="ws-form-note">This Ship will use the shared Shipmates & Ideas project database and appear in Explore.</p></form>');
  }
  async function createShip(form){
    const fd=new FormData(form);
    const roles=String(fd.get("roles")||"").split(/\n|,/).map(x=>x.trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);
    const title=String(fd.get("title")||"").trim();
    const description=String(fd.get("description")||"").trim();
    if(!roles.length||title.length<3||description.length<20){toast("Add a title, a clear description and at least one role.");return;}
    const button=form.querySelector("button[type=submit],button:not([type])");
    if(button){button.disabled=true;button.textContent="Publishing…";}
    const payload={
      created_by:state.uid,title:title,tagline:String(fd.get("tagline")||"").trim(),description:description,
      category:String(fd.get("category")||"Other"),stage:String(fd.get("stage")||"idea"),progress:0,
      time_commitment:String(fd.get("time_commitment")||"3–7 hrs/week"),
      team_size_target:Number(fd.get("team_size_target")||4),needed_roles:roles,
      open_roles:roles.map(r=>({title:r,skills:[]})),
      interests:String(fd.get("interests")||"").split(",").map(x=>x.trim()).filter(Boolean),
      visibility:"public",looking_for_crew:true,vision:description,built_so_far:"",contributions:[],collab_type:"skill-swap"
    };
    const {data,error}=await db.from("ships").insert(payload).select("*").single();
    if(error){if(button){button.disabled=false;button.textContent="Publish Ship ↗";}toast("Could not publish this Ship: "+error.message);return;}
    // Owners are explicitly recorded as crew members; duplicate trigger inserts are harmless.
    const ownerInsert=await db.from("ship_members").insert({ship_id:data.id,user_id:state.uid,is_owner:true,role:"Team Head"});
    if(ownerInsert.error&&ownerInsert.error.code!=="23505")console.warn("Owner crew record may already exist:",ownerInsert.error.message);
    closeModal();toast("Your Ship is live in the shared community.");
    await refresh();setPage("my-ships");
  }
  function taskBoardMarkup(tasks,crew,own){
    const statuses=[["todo","To do"],["in_progress","In progress"],["done","Completed"]];
    return '<section class="ws-task-room"><div class="ws-section-heading"><div><p class="ws-kicker">TURN PLANS INTO PROGRESS</p><h3>Crew task board</h3></div><span class="ws-count-pill">'+tasks.length+' tasks</span></div>'+
      '<form class="ws-task-create" data-ws-form="task"><input name="title" maxlength="160" required placeholder="Add a clear next action…"><select name="assignee_id"><option value="">Unassigned</option>'+crew.map(p=>'<option value="'+esc(p.user_id)+'">'+esc(p.display_name)+(p.is_owner?" · Team Head":"")+'</option>').join("")+'</select><button class="ws-button ws-button-primary">Add task ＋</button></form>'+
      '<div class="ws-kanban">'+statuses.map(([status,label])=>{
        const rows=tasks.filter(t=>(t.status||"todo")===status);
        return '<section class="ws-kanban-column ws-kanban-'+status+'"><div class="ws-kanban-head"><h4>'+label+'</h4><span>'+rows.length+'</span></div>'+(rows.length?rows.map(t=>{
          return '<article class="ws-kanban-card"><b>'+esc(t.title)+'</b><small>Added '+esc(new Date(t.created_at).toLocaleDateString())+'</small><label>Assigned to<select data-ws-task-assignee="'+esc(t.id)+'"><option value="" '+(!t.assignee_id?"selected":"")+'>Unassigned</option>'+crew.map(p=>'<option value="'+esc(p.user_id)+'" '+(p.user_id===t.assignee_id?"selected":"")+'>'+esc(p.display_name)+'</option>').join("")+'</select></label><div class="ws-kanban-card-foot"><select aria-label="Task status" data-ws-task-status="'+esc(t.id)+'">'+statuses.map(([id,name])=>'<option value="'+id+'" '+((t.status||"todo")===id?"selected":"")+'>'+name+'</option>').join("")+'</select>'+(own?'<button type="button" class="ws-task-delete" data-ws-action="delete-task" data-id="'+esc(t.id)+'" aria-label="Delete task">×</button>':"")+'</div></article>';
        }).join(""):'<p class="ws-empty-inline">Nothing here yet.</p>')+'</section>';
      }).join("")+'</div><p class="ws-form-note">Assign tasks to active crew members, move them through the board and mark real work as complete.</p></section>';
  }
  function shipManagementMarkup(ship){
    const stages=["idea","planning","building","prototype","beta","launched"];
    if(ship.stage&&!stages.includes(String(ship.stage).toLowerCase()))stages.unshift(ship.stage);
    const roles=neededOf(ship).join("\n");
    return '<section class="ws-panel ws-ship-editor"><div class="ws-section-heading"><div><p class="ws-kicker">TEAM HEAD CONTROLS</p><h3>Manage this Ship</h3></div><span class="ws-owner-chip">Owner tools</span></div><form class="ws-ship-edit-form" data-ws-form="ship-update"><label>Ship name<input name="title" maxlength="80" required value="'+esc(ship.title)+'"></label><label>One-line direction<input name="tagline" maxlength="140" value="'+esc(ship.tagline||"")+'"></label><label>Project description<textarea name="description" minlength="20" maxlength="4000" required>'+esc(ship.description||ship.vision||"")+'</textarea></label><label>What has been built so far<textarea name="built_so_far" maxlength="2000" placeholder="Describe the prototype, research, designs or progress already made…">'+esc(ship.built_so_far||"")+'</textarea></label><div class="ws-form-grid"><label>Roadmap stage<select name="stage">'+stages.map(v=>'<option value="'+esc(v)+'" '+(String(ship.stage).toLowerCase()===v.toLowerCase()?"selected":"")+'>'+esc(v.charAt(0).toUpperCase()+v.slice(1))+'</option>').join("")+'</select></label><label>Progress (%)<input type="number" min="0" max="100" name="progress" value="'+Math.max(0,Math.min(100,Number(ship.progress)||0))+'"></label><label>Weekly commitment<select name="time_commitment">'+["1–3 hrs/week","3–7 hrs/week","7–15 hrs/week","15+ hrs/week","Flexible"].map(v=>'<option '+(ship.time_commitment===v?"selected":"")+'>'+v+'</option>').join("")+'</select></label><label>Crew target<input type="number" min="2" max="20" name="team_size_target" value="'+Math.max(2,Number(ship.team_size_target)||4)+'"></label></div><label>Roles needed (one per line)<textarea name="roles" placeholder="Frontend developer&#10;UI designer">'+esc(roles)+'</textarea></label><label>Interests (comma-separated)<input name="interests" value="'+esc((ship.interests||[]).join(", "))+'"></label><label class="ws-check-row"><input type="checkbox" name="looking_for_crew" '+(ship.looking_for_crew===false?"":"checked")+'> This Ship is currently looking for crew</label><button class="ws-button ws-button-primary">Save Ship changes ↗</button></form></section>';
  }
function parseJournalEntry(value){
    if(typeof value!=="string")return {body:String(value??""),author:"",at:""};
    try{
      const parsed=JSON.parse(value);
      if(parsed&&parsed.kind==="journal"&&typeof parsed.body==="string")return {body:parsed.body,author:typeof parsed.author==="string"?parsed.author:"",at:typeof parsed.at==="string"?parsed.at:""};
    }catch(_error){/* Older journal entries are plain text. */}
    return {body:value,author:"",at:""};
  }
  function journalDate(value){if(!value)return "";const date=new Date(value);return Number.isNaN(date.getTime())?"":date.toLocaleString();}
  async function openShip(shipId){
    const ship=state.ships.find(s=>s.id===shipId);
    if(!ship){toast("This Ship is no longer available.");return;}
    state.activeShip=ship;
    const own=mine(ship),member=memberOf(ship.id)||own;
    const req=state.requests.find(r=>r.ship_id===ship.id&&r.user_id===state.uid);
    const conv=state.conversations.find(c=>c.ship_id===ship.id&&(c.member_id===state.uid||c.owner_id===state.uid));
    const [crewRows,tasksResult,messagesResult]=await Promise.all([
      safeQuery(db.from("ship_members").select("user_id,role,is_owner").eq("ship_id",ship.id),"Crew roster"),
      member?safeQuery(db.from("ship_tasks").select("*").eq("ship_id",ship.id).order("created_at",{ascending:true}),"Crew tasks"):Promise.resolve([]),
      conv?db.from("messages").select("*").eq("conversation_id",conv.id).order("created_at",{ascending:true}):Promise.resolve({data:[],error:null})
    ]);
    const crewIds=[...new Set(crewRows.map(m=>m.user_id))];
    const crewProfiles=crewIds.length?await safeQuery(db.from("profiles").select("id,display_name,avatar_url,headline").in("id",crewIds),"Crew profiles"):[];
    state.activeCrew=crewRows.map(m=>{
      const person=crewProfiles.find(p=>p.id===m.user_id)||state.people.find(p=>p.id===m.user_id)||{};
      return {...m,display_name:person.display_name||"Ship Swap member",avatar_url:person.avatar_url||null,headline:person.headline||""};
    });
    const tasks=tasksResult||[];
    const messages=messagesResult&&messagesResult.data||[];
    const roleList=neededOf(ship);
    const taskDone=tasks.filter(t=>t.status==="done").length;
    const taskProgress=tasks.length?Math.round(taskDone/tasks.length*100):0;
    const journal=Array.isArray(ship.contributions)?ship.contributions:[];
    const teamMarkup='<section class="ws-panel ws-ship-team"><div class="ws-section-heading"><div><p class="ws-kicker">THE PEOPLE ON THIS SHIP</p><h3>Crew roster</h3></div><span class="ws-count-pill">'+state.activeCrew.length+' / '+esc(ship.team_size_target||4)+' crew</span></div><div class="ws-crew-grid">'+(state.activeCrew.map(p=>'<div class="ws-crew-person"><span class="ws-crew-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc((p.display_name||"M").charAt(0).toUpperCase()))+'</span><span><b>'+esc(p.display_name)+'</b><small>'+esc(p.is_owner?"Team Head":p.role||"Crew member")+'</small></span></div>').join("")||'<p class="ws-empty-inline">No crew members are listed yet.</p>')+'</div></section>';
    const board=member?taskBoardMarkup(tasks,state.activeCrew,own):"";
    const editor=own?shipManagementMarkup(ship):"";
    const journalMarkup='<section class="ws-panel ws-ship-journal"><div class="ws-section-heading"><div><p class="ws-kicker">SHARED PROJECT LOG</p><h3>Ship journal</h3></div><span class="ws-count-pill">'+journal.length+' updates</span></div>'+(journal.length?'<div class="ws-journal-list">'+journal.slice(0,20).map(entry=>{const item=parseJournalEntry(entry);return '<article class="ws-journal-entry"><span>✦</span><div><p>'+esc(item.body)+'</p>'+(item.author||item.at?'<small>'+esc(item.author||"Crew update")+(item.at?' · '+esc(journalDate(item.at)):"")+'</small>':"")+'</div></article>';}).join("")+'</div>':'<p class="ws-empty-inline">The Team Head can post progress notes and decisions here. Updates are stored on the shared Ship record.</p>')+(own?'<form class="ws-journal-form" data-ws-form="ship-journal"><textarea name="entry" maxlength="800" required placeholder="Share a short progress update, decision or next milestone…"></textarea><button class="ws-button ws-button-primary">Post team update ↗</button></form>':"")+'</section>';
    const conversation=conv&&!own?'<section class="ws-chat-box"><div class="ws-section-heading"><div><p class="ws-kicker">PRIVATE CONVERSATION</p><h3>Talk with the Team Head</h3></div><button class="ws-text-link" data-ws-action="refresh-messages">Refresh ↻</button></div><div class="ws-modal-messages">'+(messages.map(m=>'<div class="ws-message '+(m.sender_id===state.uid?"mine":"")+'">'+esc(m.body)+'<small>'+(m.sender_id===state.uid?"You":"Team Head")+'</small></div>').join("")||'<p class="ws-empty-inline">No messages yet.</p>')+'</div><form data-ws-form="modal-message"><textarea name="body" required maxlength="4000" placeholder="Write a thoughtful message…"></textarea><button class="ws-button ws-button-primary">Send message ↗</button></form></section>':"";
    const markup='<div class="ws-ship-control-room">'+
      '<div class="ws-ship-control-head"><div><p class="ws-kicker">'+esc(ship.category||"PROJECT")+' · '+(own?"YOUR SHIP":"COMMUNITY SHIP")+'</p><h2 id="detailTitle">'+esc(ship.title)+'</h2><p>'+esc(ship.tagline||ship.description||"A Ship in progress.")+'</p></div><span class="ws-ship-state">'+esc(ship.stage||"Idea")+'</span></div>'+
      '<div class="ws-ship-progress-row"><div><span>SHIP PROGRESS</span><b>'+Math.round(Number(ship.progress)||0)+'%</b></div>'+progress(ship.progress)+'<small>'+taskDone+' of '+tasks.length+' tasks complete · '+taskProgress+'% task completion</small></div>'+
      '<div class="ws-modal-meta"><span>Time: '+esc(ship.time_commitment||"Flexible")+'</span><span>Crew target: '+esc(ship.team_size_target||4)+'</span><span>Open roles: '+roleList.length+'</span><span>'+esc(ship.looking_for_crew===false?"Not recruiting":"Looking for crew")+'</span></div>'+
      '<section class="ws-ship-overview"><h3>What this Ship is building</h3><p>'+esc(ship.description||ship.vision||"The Team Head will add more details soon.")+'</p>'+(ship.built_so_far?'<div class="ws-built-so-far"><b>Built so far</b><p>'+esc(ship.built_so_far)+'</p></div>':"")+'<h4>Roles this crew needs</h4><div class="ws-chip-row">'+roleList.map(r=>'<span class="ws-chip">'+esc(r)+'</span>').join("")+'</div><p class="ws-form-note">Team Head: '+esc(ownerName(ship.created_by))+'</p></section>'+
      (own?'<div class="ws-inline-note">You lead this Ship. Update its direction, keep the journal current and assign work fairly.</div>':member?'<div class="ws-inline-note">You are part of this crew. Welcome aboard—your tasks and project updates are shared with the team.</div>':req?'<div class="ws-inline-note">Your request status: <b>'+esc(req.status)+'</b></div>':'<div class="ws-inline-note">Explore first, talk to the Team Head, then decide whether to send an interest request.</div>')+
      (!own&&!member&&!req?'<button class="ws-button ws-button-primary" data-ws-action="start-talk" data-id="'+esc(ship.id)+'">Talk to the Team Head</button>':"")+
      (own||member?teamMarkup:"")+
      (own?editor:"")+
      (member?board:"")+
      (own||member?journalMarkup:"")+
      (conv&&!own?conversation:"")+
      (conv&&!own&&!req&&messages.some(m=>m.sender_id===state.uid&&m.kind!=="system")?'<form class="ws-interest-form" data-ws-form="interest"><h3>Send an interest request</h3><label>Role<select name="role"><option value="">Flexible contributor</option>'+roleList.map(r=>'<option>'+esc(r)+'</option>').join("")+'</select></label><label>What could you contribute?<textarea name="contribution" maxlength="1500" required placeholder="Share what you could help with and what you would like to learn."></textarea></label><label>Availability<input name="availability" maxlength="80" value="'+esc(state.profile.availability||"")+'" placeholder="e.g. 3–7 hours a week"></label><button class="ws-button ws-button-primary">Send interest request ↗</button></form>':"")+
      (req&&!member?'<div class="ws-inline-note">Request status: <b>'+esc(req.status)+'</b></div>':"")+
      '<div class="ws-ship-modal-footer"><button class="ws-button ws-button-soft" data-ws-action="close-modal">Close workspace</button>'+(own?'<button class="ws-button ws-button-danger" data-ws-action="archive-ship" data-id="'+esc(ship.id)+'">Archive Ship</button>':"")+'</div>'+
      '</div>';
    state.tasks=tasks;
    state.activeConversation=conv?conv.id:null;
    state.messages=messages;
    await openModal(markup);
  }
  async function startTalk(shipId){
    const ship=state.ships.find(s=>s.id===shipId);
    if(!ship||mine(ship)){toast("This is your Ship.");return;}
    let conv=state.conversations.find(c=>c.ship_id===shipId&&c.member_id===state.uid);
    if(!conv){
      const created=await db.from("conversations").insert({ship_id:shipId,member_id:state.uid,owner_id:ship.created_by}).select("*").single();
      if(created.error){toast("Could not start conversation: "+created.error.message);return;}
      conv=created.data;state.conversations.unshift(conv);
    }
    state.activeConversation=conv.id;
    const {error}=await db.from("messages").insert({conversation_id:conv.id,sender_id:state.uid,kind:"system",body:"You are discussing "+ship.title+"."});
    if(error&&error.code!=="23505")console.warn("Conversation starter note:",error.message);
    const notify=await db.rpc("create_notification",{p_user_id:ship.created_by,p_type:"conversation",p_title:"Someone wants to talk about your Ship",p_body:"A new conversation started about "+ship.title,p_link:"/messages"});
    if(notify.error)console.warn("Notification could not be sent:",notify.error.message);
    await refresh();
    await openShip(shipId);
  }
  async function loadMessages(conversationId){
    const {data,error}=await db.from("messages").select("*").eq("conversation_id",conversationId).order("created_at",{ascending:true}).limit(150);
    if(error){toast("Could not load messages: "+error.message);return;}
    state.messages=data||[];state.activeConversation=conversationId;render();
  }
  async function sendMessage(form,conversationId){
    const fd=new FormData(form);const body=String(fd.get("body")||"").trim();
    if(!body)return;
    const {error}=await db.from("messages").insert({conversation_id:conversationId,sender_id:state.uid,body:body});
    if(error){toast("Message could not be sent: "+error.message);return;}
    await db.from("conversations").update({updated_at:new Date().toISOString()}).eq("id",conversationId);
    const conv=state.conversations.find(c=>c.id===conversationId);
    if(conv){
      const other=conv.member_id===state.uid?conv.owner_id:conv.member_id;
      const notify=await db.rpc("create_notification",{p_user_id:other,p_type:"message",p_title:"New message",p_body:body.slice(0,100),p_link:"/messages"});
      if(notify.error)console.warn("Notification could not be sent:",notify.error.message);
    }
    const returnShipId=state.activeShip&&state.activeShip.id;
    await loadMessages(conversationId);
    if(returnShipId)await openShip(returnShipId);
  }
  async function sendInterest(form){
    const ship=state.activeShip;if(!ship)return;
    const fd=new FormData(form);
    const role=String(fd.get("role")||"").trim();
    const contribution=String(fd.get("contribution")||"").trim();
    const availability=String(fd.get("availability")||"").trim();
    if(!contribution){toast("Add a short note before sending your request.");return;}
    const {data,error}=await db.from("join_requests").insert({
      ship_id:ship.id,user_id:state.uid,role:role||null,availability:availability||null,
      contribution:contribution,message:contribution,conversation_id:state.activeConversation
    }).select("*").single();
    if(error){toast("Could not send interest request: "+error.message);return;}
    state.requests.unshift(data);
    const notify=await db.rpc("create_notification",{p_user_id:ship.created_by,p_type:"interest",p_title:"New interest request",p_body:"Someone would like to join "+ship.title,p_link:"/opportunities"});
    if(notify.error)console.warn("Notification could not be sent:",notify.error.message);
    toast("Your request has been sent to the Team Head.");
    await refresh();await openShip(ship.id);
  }
  async function respond(id,status){
    const req=state.requests.find(r=>r.id===id);if(!req)return;
    const ship=state.ships.find(s=>s.id===req.ship_id);
    const {error}=await db.from("join_requests").update({status:status}).eq("id",id);
    if(error){toast("Could not update request: "+error.message);return;}
    if(status==="accepted"){
      const member=await db.from("ship_members").insert({ship_id:req.ship_id,user_id:req.user_id,role:req.role||null});
      if(member.error&&member.error.code!=="23505")console.warn("Crew membership:",member.error.message);
    }
    const notify=await db.rpc("create_notification",{p_user_id:req.user_id,p_type:status==="accepted"?"accepted":"declined",p_title:status==="accepted"?"Welcome to the crew":"Not selected this time",p_body:status==="accepted"?"You have been added to "+(ship&&ship.title||"the Ship")+".":"The Team Head decided to go another way. Explore other Ships.",p_link:status==="accepted"?"/my-ships":"/opportunities"});
    if(notify.error)console.warn("Notification could not be sent:",notify.error.message);
    toast(status==="accepted"?"Accepted — crew membership updated.":"Request declined.");
    await refresh();setPage("opportunities");
  }
  async function toggleSave(shipId){
    const saved=state.saved.includes(shipId);
    if(saved){
      const {error}=await db.from("saved_ships").delete().eq("ship_id",shipId).eq("user_id",state.uid);
      if(error){toast("Could not remove saved Ship.");return;}
      state.saved=state.saved.filter(x=>x!==shipId);
    }else{
      const {error}=await db.from("saved_ships").insert({ship_id:shipId,user_id:state.uid});
      if(error&&error.code!=="23505"){toast("Could not save this Ship: "+error.message);return;}
      state.saved.push(shipId);
    }
    render();
  }
async function createTask(form){
    const fd=new FormData(form);const title=String(fd.get("title")||"").trim();
    if(!title||!state.activeShip)return;
    const assignee=String(fd.get("assignee_id")||"").trim();
    if(assignee&&!state.activeCrew.some(m=>m.user_id===assignee)){toast("Choose someone from this Ship's active crew.");return;}
    const {error}=await db.from("ship_tasks").insert({
      ship_id:state.activeShip.id,title:title,created_by:state.uid,status:"todo",assignee_id:assignee||null
    });
    if(error){toast("Could not add the task: "+error.message);return;}
    await refresh();await openShip(state.activeShip.id);
  }
  async function updateTask(id,patch){
    const task=(state.tasks||[]).find(t=>t.id===id)||(state.workTasks||[]).find(t=>t.id===id);
    const shipId=state.activeShip&&state.activeShip.id||task&&task.ship_id;
    if(!shipId){toast("Could not find the Ship for this task. Refresh and try again.");return;}
    if(patch.assignee_id&&!state.activeCrew.some(m=>m.user_id===patch.assignee_id)){toast("Tasks can only be assigned to this Ship's active crew.");return;}
    const {error}=await db.from("ship_tasks").update({...patch,updated_at:new Date().toISOString()}).eq("id",id).eq("ship_id",shipId).select("id").single();
    if(error){toast("Could not update this task: "+error.message);return;}
    const wasInShip=!!state.activeShip;
    await refresh();
    if(wasInShip)await openShip(shipId);else setPage("my-work");
    toast("Task updated.");
  }
  async function deleteTask(id){
    if(!state.activeShip||!mine(state.activeShip)){toast("Only the Team Head can remove tasks.");return;}
    if(!window.confirm("Remove this task from the Ship board?"))return;
    const {error}=await db.from("ship_tasks").delete().eq("id",id);
    if(error){toast("Could not delete this task: "+error.message);return;}
    await refresh();await openShip(state.activeShip.id);
  }
  async function updateShip(form){
    const ship=state.activeShip;if(!ship||!mine(ship))return;
    const fd=new FormData(form);
    const roles=String(fd.get("roles")||"").split(/\n|,/).map(x=>x.trim()).filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);
    const progressValue=Math.max(0,Math.min(100,Number(fd.get("progress"))||0));
    const teamTarget=Math.max(2,Math.min(20,Number(fd.get("team_size_target"))||4));
    const payload={
      title:String(fd.get("title")||"").trim(),
      tagline:String(fd.get("tagline")||"").trim(),
      description:String(fd.get("description")||"").trim(),
      vision:String(fd.get("description")||"").trim(),
      built_so_far:String(fd.get("built_so_far")||"").trim(),
      stage:String(fd.get("stage")||"idea").trim(),
      progress:progressValue,
      time_commitment:String(fd.get("time_commitment")||"Flexible"),
      team_size_target:teamTarget,
      needed_roles:roles,
      open_roles:roles.map(r=>({title:r,skills:[]})),
      interests:String(fd.get("interests")||"").split(",").map(x=>x.trim()).filter(Boolean),
      looking_for_crew:fd.get("looking_for_crew")==="on",
      updated_at:new Date().toISOString()
    };
    if(payload.title.length<3||payload.description.length<20){toast("Add a clear Ship name and description before saving.");return;}
    const {data,error}=await db.from("ships").update(payload).eq("id",ship.id).select("*").single();
    if(error){toast("Could not save Ship changes: "+error.message);return;}
    state.ships=state.ships.map(s=>s.id===data.id?data:s);
    state.activeShip=data;
    toast("Ship details updated across the shared workspace.");
    await openShip(data.id);
  }
  async function postShipJournal(form){
    const ship=state.activeShip;if(!ship||!mine(ship))return;
    const fd=new FormData(form);const entry=String(fd.get("entry")||"").trim();
    if(!entry)return;
    const name=state.profile&&state.profile.display_name||"Team Head";
    const stamp=new Date().toISOString();
    const next=[stamp+" · "+name+" — "+entry,...(Array.isArray(ship.contributions)?ship.contributions:[])].slice(0,40);
    const {data,error}=await db.from("ships").update({contributions:next,updated_at:stamp}).eq("id",ship.id).select("*").single();
    if(error){toast("Could not publish the Ship update: "+error.message);return;}
    state.ships=state.ships.map(s=>s.id===data.id?data:s);
    state.activeShip=data;
    toast("Team update posted to the shared Ship journal.");
    await openShip(data.id);
  }
  async function saveProfile(form){
    const fd=new FormData(form);
    const patch={display_name:String(fd.get("display_name")||"").trim(),headline:String(fd.get("headline")||"").trim(),updated_at:new Date().toISOString()};
    const {error}=await db.from("profiles").update(patch).eq("id",state.uid);
    if(error){toast("Could not update profile: "+error.message);return;}
    state.profile={...state.profile,...patch};toast("Profile saved.");render();
  }
  document.addEventListener("click",async function(event){
    const page=event.target.closest("[data-ws-page]");
    if(page){event.preventDefault();setPage(page.dataset.wsPage);return;}
    const open=event.target.closest("[data-ws-open-ship]");
    if(open){await openShip(open.dataset.wsOpenShip);return;}
    const conv=event.target.closest("[data-ws-conversation]");
    if(conv){await loadMessages(conv.dataset.wsConversation);return;}
    const tab=event.target.closest("[data-ws-tab]");
    if(tab){state.requestTab=tab.dataset.wsTab;render();return;}
    const action=event.target.closest("[data-ws-action]");
    if(!action)return;
    const id=action.dataset.id;
    
    switch(action.dataset.wsAction){
      case "create-ship":createShipModal();break;
      case "close-modal":closeModal();break;
      case "save":await toggleSave(id);break;
      case "start-talk":await startTalk(id);break;
      case "respond":await respond(id,action.dataset.status);break;
      case "edit-onboarding":closeModal();if(window.startEditProfile)window.startEditProfile();else toast("Use Edit Profile from your onboarding menu.");break;
      case "refresh-messages":if(state.activeShip)await openShip(state.activeShip.id);else if(state.activeConversation)await loadMessages(state.activeConversation);break;
      case "signout":await db.auth.signOut();closeModal();window.location.reload();break;
      case "archive-ship":
        if(state.activeShip&&mine(state.activeShip)&&window.confirm("Archive this Ship? It will stop appearing in open Opportunities.")){
          const {error}=await db.from("ships").update({looking_for_crew:false,status:"archived",updated_at:new Date().toISOString()}).eq("id",state.activeShip.id);
          if(error){toast("Could not archive this Ship: "+error.message);break;}
          closeModal();toast("Ship archived. You can still access it from My Ships.");await refresh();setPage("my-ships");
        }
        break;
      case "delete-task":await deleteTask(id);break;
      case "mark-notifications":
        await db.from("notifications").update({read:true}).eq("user_id",state.uid).eq("read",false);
        state.notifications=state.notifications.map(n=>({...n,read:true}));render();break;
    }
  });
  document.addEventListener("input",function(event){
    if(event.target.matches("[data-ws-search]")){state.search=event.target.value;const pos=event.target.selectionStart;render();const box=document.querySelector("[data-ws-search]");if(box){box.focus();box.setSelectionRange(pos,pos);}}
  });
  document.addEventListener("change",async function(event){
    if(event.target.matches("[data-ws-category]")){state.category=event.target.value;render();}
    if(event.target.matches("[data-ws-stage]")){state.stageFilter=event.target.value;render();}
    if(event.target.matches("[data-ws-task-status]"))await updateTask(event.target.dataset.wsTaskStatus,{status:event.target.value});
    if(event.target.matches("[data-ws-mywork-status]"))await updateTask(event.target.dataset.wsMyworkStatus,{status:event.target.value});
    if(event.target.matches("[data-ws-task-assignee]"))await updateTask(event.target.dataset.wsTaskAssignee,{assignee_id:event.target.value||null});
  });
  document.addEventListener("submit",async function(event){
    const form=event.target.closest("[data-ws-form]");
    if(!form)return;
    event.preventDefault();
    switch(form.dataset.wsForm){
      case "create-ship":await createShip(form);break;
      case "message":if(state.activeConversation)await sendMessage(form,state.activeConversation);break;
      case "modal-message":if(state.activeConversation)await sendMessage(form,state.activeConversation);break;
      case "interest":await sendInterest(form);break;
      case "task":await createTask(form);break;
      case "ship-update":await updateShip(form);break;
      case "ship-journal":await postShipJournal(form);break;
      case "profile":await saveProfile(form);break;
    }
  });
  document.addEventListener("keydown",function(event){if(event.key==="Escape"){closeModal();}});
  window.renderShipSwapWorkspace=async function(){
    try{
      if(!db)throw new Error("The shared Supabase client did not load.");
      if(typeof showView==="function")showView("discovery");
      await loadData();
      await render();
    }catch(error){
      console.error(error);
      if(root())root().innerHTML='<div class="ws-error"><div>⚓</div><h2>We could not open your Ship Swap workspace</h2><p>'+esc(error.message||"Please sign in and try again.")+'</p><button class="ws-button ws-button-primary" onclick="window.location.reload()">Try again</button></div>';
      else if(typeof showToast==="function")showToast(error.message||"Workspace unavailable.");
    }
  };
})();