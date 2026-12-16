const {chromium,webkit,devices,expect}=require(process.cwd()+'/node_modules/@playwright/test');
const fs=require('node:fs/promises');
const {createServer}=require('node:http');
const {createHash,randomBytes,randomUUID}=require('node:crypto');
const {Pool}=require(process.cwd()+'/node_modules/pg');
const base='http://localhost:3144';
const evidence=process.env.SIE_BROWSER_EVIDENCE_DIR;
const run=randomUUID().slice(0,8);
const accountA='alpha-'+run+'@example.invalid',accountB='beta-'+run+'@example.invalid';
const destination='/excellence/snapshot';
async function response(page,path){return page.request.get(base+path);}
async function json(page,path){const r=await response(page,path);if(!r.ok())throw Error(path+' '+r.status());return r.json();}
async function mailLink(address,count){
 for(let i=0;i<60;i++){
  let lines=[];
  try{lines=(await fs.readFile('/tmp/sie-browser-outbox.jsonl','utf8')).trim().split('\n').map(x=>JSON.parse(x));}catch{}
  const found=lines.filter(m=>m.to.includes(address));
  if(found.length>=count)return found.at(-1).text.match(/http:\/\/localhost:3144\/access#[A-Za-z0-9_-]+/)[0];
  await new Promise(r=>setTimeout(r,220));
 }
 throw Error('No captured synthetic mail');
}
async function signIn(page,address,path,count=1){
 await page.waitForURL('**/login?next=*');
 expect(new URL(page.url()).searchParams.get('next')).toBe(path);
 await page.getByRole('button',{name:'Continue with email'}).click();
 await page.locator('input[type=email]').fill(address);
 await page.getByRole('button',{name:/Email my sign-in link/i}).click();
 await expect(page.getByRole('heading',{name:'Check your inbox.'})).toBeVisible();
 const link=await mailLink(address,count);
 await page.goto(link,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Confirm email and continue'}).click();
 await page.waitForURL('**'+path);
 return link;
}
async function capture(page,path,filename){
 await page.goto(base+path,{waitUntil:'load'});
 expect((await json(page,'/api/account')).user.emailVerified).toBe(true);
 await page.locator(path===destination?'#current-assessment-question':'.header-future').first().waitFor();
 await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});
 await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 await page.screenshot({path:evidence+'/'+filename,animations:'disabled'});
}
async function assertFits(page){
 await expect(page.locator('.workspace-tracker')).toHaveCount(0);
 await expect(page.getByRole('navigation',{name:'Assessment navigation'})).toBeInViewport({ratio:1});
 const card=page.locator('#main section').first();
 expect(await card.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
}
async function start(page){const b=page.getByRole('button',{name:/Start the assessment/});if(await b.isVisible())await b.click();}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
 const mobileBrowser=process.env.SIE_TEST_WEBKIT==='1'?await webkit.launch():browser;
 const errors=[];
 async function trackedContext(options={},engine=browser) {
   const context=await engine.newContext(options);
   context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
   return context;
 }
 let broker;
 const sie=new Pool({connectionString:'postgresql://mid_validation_runtime@127.0.0.1:55417/mid_browser_synthetic',options:'-c search_path=mid_excellence,pg_catalog,pg_temp'});
 try{
 if(process.env.SIE_MOBILE_ONLY==='1'){
   const mobile=await trackedContext(devices["iPhone 13 Mini"],mobileBrowser);
   const m=await mobile.newPage();
   await m.goto(base+destination);
   await signIn(m,accountA,destination);
   await expect(m.locator('#current-assessment-question')).toBeVisible();
   const header=m.locator('#main header').first();
   const save=header.getByRole('button',{name:'Save & exit'});
   const [bar,exit,label]=await Promise.all([header.boundingBox(),save.boundingBox(),header.locator('a[aria-current]').boundingBox()]);
   expect(bar).toBeTruthy();
   expect(exit.y+exit.height).toBeLessThanOrEqual(bar.y+bar.height+1);
   expect(label.y+label.height).toBeLessThanOrEqual(bar.y+bar.height+1);
   expect(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await expect(m.getByRole('button',{name:/Next question/})).toBeInViewport();
   if(evidence)await capture(m,destination,'mobile-assessment.png');
   await save.tap();
   await m.waitForURL('**/excellence/dashboard');
   console.log('PASS iPhone 13 mini WebKit header fit, visible assessment actions and tap-to-save');
   return;
 }
 const context=await trackedContext();
 const page=await context.newPage();page.setDefaultTimeout(15000);
 await page.goto(base+'/social-impact-excellence');
 await page.getByRole('link',{name:'Start your Impact Maturity Assessment'}).first().click();
 const firstLink=await signIn(page,accountA,destination);
 const a=await json(page,'/api/account');
 expect(a.user.email).toBe(accountA);
 await start(page);
 await expect(page.locator('#current-assessment-question')).toContainText('purpose and the impact');
 await page.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^2 /}).click();
 await page.getByRole('button',{name:/Next question/}).click();
 await expect(page.locator('#current-assessment-question')).toContainText('key stakeholders');
 await expect.poll(async()=>(await json(page,'/excellence/api/assessment-draft')).draft?.answers[0]).toBe(2);
 await page.getByRole('button',{name:'Save & exit'}).click();
 await page.waitForURL('**/excellence/dashboard');
 await context.close();
 const newA=await trackedContext();const second=await newA.newPage();second.setDefaultTimeout(15000);
 await second.goto(base+'/excellence/dashboard');
 await signIn(second,accountA,'/excellence/dashboard',2);
 const a2=await json(second,'/api/account');expect(a2.user.id).toBe(a.user.id);
 await second.goto(base+destination);
 await expect(second.locator('#current-assessment-question')).toContainText('key stakeholders');
 expect((await json(second,'/excellence/api/assessment-draft')).draft.answers[0]).toBe(2);
 console.log('PASS real MID email-link sign-in, return, and same-account resume in a new browser context');

 const replay=await (await trackedContext()).newPage();
 await replay.goto(firstLink);await replay.getByRole('button',{name:'Confirm email and continue'}).click();await expect(replay.getByRole('alert').filter({hasText:/already been used|expired|invalid/i})).toBeVisible();
 await replay.context().close();
 if(process.env.SIE_TEST_PASSWORD_BROKER==='1'){
   const id='password-rehearsal-'+run;
   const email=id+'@example.invalid';
   const password=randomUUID();
   const brokerToken=randomUUID();
   await sie.query("INSERT INTO director.users(id,email,name,email_verified_at,canonical_owner_id) VALUES($1,$2,'Synthetic password actor',now(),$1)",[id,email]);
   broker=createServer(async(request,response)=>{
     if(request.url!=='/api/readiness-account'){response.writeHead(404).end();return;}
     const parts=[];
     for await(const part of request)parts.push(part);
     const input={};
     if(parts.length)Object.assign(input,JSON.parse(Buffer.concat(parts).toString()));
     const valid=request.method==='GET'
       ?(request.headers.cookie||'').includes('msi_sorp_session='+brokerToken)
       :input.email===email&&input.password===password&&input.action==='login';
     response.setHeader('content-type','application/json');
     if(!valid){response.writeHead(401).end(JSON.stringify({error:'Invalid synthetic credentials'}));return;}
     if(request.method==='POST')response.setHeader('set-cookie','msi_sorp_session='+brokerToken+'; Path=/; HttpOnly; SameSite=Lax');
     response.end(JSON.stringify({signedIn:true,account:{id,email,name:'Synthetic password actor'}}));
   });
   await new Promise((resolve,reject)=>broker.once('error',reject).listen(3146,'127.0.0.1',resolve));
   const passwordContext=await trackedContext();
   expect((await passwordContext.request.post(base+'/api/account',{headers:{origin:base},data:{action:'login',email,password}})).status()).toBe(200);
   const passwordPage=await passwordContext.newPage();
   await passwordPage.goto(base+destination);
   await expect(passwordPage.locator('#current-assessment-question')).toContainText('purpose and the impact');
   expect((await json(passwordPage,'/excellence/api/assessment-draft')).draft).toBeNull();
   await passwordContext.close();
   console.log('PASS established MID password-session entry against a simulated upstream account service');
 }

 const bctx=await trackedContext(devices["iPhone 13 Mini"],mobileBrowser); const b=await bctx.newPage();b.setDefaultTimeout(15000);
 await b.goto(base+'/account');
 await b.getByRole('link',{name:'Open your Excellence workspace'}).click();
 await signIn(b,accountB,'/excellence/dashboard');
 expect((await json(b,'/api/account')).user.id).not.toBe(a.user.id);
 expect((await json(b,'/excellence/api/assessment-draft')).draft).toBeNull();
 await b.goto(base+destination);await start(b);
 expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(evidence) await capture(b,destination,'mobile-assessment.png');
 await b.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^4 /}).click();
 await expect.poll(async()=>(await json(b,'/excellence/api/assessment-draft')).draft?.answers[0]).toBe(4);
 expect((await json(second,'/excellence/api/assessment-draft')).draft.answers[0]).toBe(2);
 const attack=await b.request.post(base+'/excellence/api/assessment-draft',{headers:{origin:'https://untrusted.example'},data:{}});
 expect(attack.status()).toBeGreaterThanOrEqual(400);
 console.log('PASS account entry, second-user isolation, replay and off-origin mutation denial');

 for(let question=2;question<=25;question++){
   await expect(second.getByText('Question '+String(question).padStart(2,'0')+' of 25')).toBeVisible();
   await assertFits(second);
   await second.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^3 /}).click();
   await second.getByRole('button',{name:question===25?/Complete assessment/:/Next question/}).click();
 }
 await second.waitForURL(/\/excellence\/reports\/[a-z0-9-]+/,{timeout:30000});
 await expect(second.getByRole('heading',{name:'Your report is ready.'})).toBeVisible();
 const path=new URL(second.url()).pathname;
 const reportId=path.split('/').pop();
 if(process.env.SIE_TEST_NOTIFICATIONS==='1'){
   await expect(second.getByText(/We’ve emailed your private digital report link/)).toBeVisible();
   const messages=(await fs.readFile('/tmp/sie-browser-outbox.jsonl','utf8')).trim().split('\n').map(line=>JSON.parse(line));
   expect(messages.some(mail=>mail.to.includes(accountA) && mail.text.includes(base+path) && !mail.text.includes('#'))).toBe(true);
   console.log('PASS assessment-ready message captured locally with the authenticated report URL');
 }
 const shareEndpoint=base+'/excellence/api/reports/'+reportId+'/share';
 expect((await b.request.post(shareEndpoint,{headers:{origin:base}})).status()).toBe(404);
 await second.getByRole('button',{name:'Create a shared link'}).click();
 const sharedLink=second.getByLabel('Shared report link');
 await expect(sharedLink).toBeVisible();
 const forwarded=await sharedLink.inputValue();
 const shared=await trackedContext();
 const sharedPage=await shared.newPage();
 await sharedPage.goto(forwarded);
 await expect(sharedPage.getByRole('heading',{name:'Your five pillars'})).toBeVisible();
 await second.getByRole('button',{name:'Revoke shared links'}).click();
 await expect(second.getByText('Previous shared links have been revoked.')).toBeVisible();
 const revokedUrl=new URL(forwarded);revokedUrl.searchParams.set('check','revoked');
 await sharedPage.goto(revokedUrl.href);
 await expect(sharedPage.getByText('This shared link is invalid, expired or revoked.')).toBeVisible();
 await shared.close();
 console.log('PASS explicit report sharing with a fragment link, access without sign-in, and immediate revocation');
 expect((await response(b,path)).status()).toBe(404);
 const pdf='/excellence/api/reports/'+reportId+'/pdf';
 expect((await response(b,pdf)).status()).toBe(404);
 const goodPdf=await response(second,pdf);expect(goodPdf.status()).toBe(200);expect((await goodPdf.body()).subarray(0,5).toString()).toBe('%PDF-');
 await second.goto(base+'/excellence/reports');await expect(second.getByText('Report library',{exact:true})).toBeVisible();
 console.log('PASS original 25-question browser assessment, results, history and PDF ownership');
 if(evidence){
   await fs.mkdir(evidence,{recursive:true});
   await capture(second,'/excellence/reports','report-library.png');
 }

 const {rows:[organisation]}=await sie.query('SELECT o.id AS organisation_id,o.slug FROM organisation_members om JOIN users u ON u.id=om.user_id JOIN organisations o ON o.id=om.organisation_id WHERE u.email=$1',[accountA]);
 const rejected=await second.request.post(base+'/excellence/api/staff/pillars',{headers:{origin:base},data:{organisationId:organisation.organisation_id,pillar:'purpose',active:true}});
 expect(rejected.status()).toBe(403);
 const founderId='founder_marcus_warry';
 const founderEmail='founder-shared-schema@example.invalid';
 const founderToken=randomBytes(32).toString('base64url');
 await sie.query("INSERT INTO director.users(id,email,name,email_verified_at,canonical_owner_id,account_class) VALUES($1,$2,'Synthetic founder',now(),$1,'founder') ON CONFLICT(id) DO NOTHING", [founderId,founderEmail]);
 await sie.query("INSERT INTO director.access_sessions(token_hash,owner_id,kind,expires_at,verified_email) VALUES($1,$2,'email',now()+interval '1 hour',$3)", [createHash('sha256').update(founderToken).digest('hex'),founderId,founderEmail]);
 const staff=await trackedContext();
 await staff.addCookies([{name:'mid_saved',value:founderToken,url:base,httpOnly:true}]);
 const staffPage=await staff.newPage();
 await staffPage.goto(base+'/excellence/staff/'+organisation.slug);
 for(const label of ['Purpose','Data']){
   await staffPage.getByRole('button',{name:'Activate '+label,exact:true}).click();
   await expect(staffPage.getByRole('button',{name:'Deactivate '+label,exact:true})).toBeVisible();
 }
 console.log('PASS MID founder-only programme activation through the browser, with a synthetic non-billable founder session');
 const wrongWorkspace=await second.request.post(base+'/excellence/api/purpose',{headers:{origin:base},data:{organisationId:randomUUID(),action:'draft'}});
 expect(wrongWorkspace.status()).toBe(409);
 await second.goto(base+'/excellence/purpose/assessment');
 await second.getByLabel('Role',{exact:true}).fill('Synthetic impact lead');
 await second.getByRole('button',{name:'Begin assessment'}).click();
 for(let q=1;q<=25;q++){
   await expect(second.getByText('Question '+q+' of 25',{exact:true})).toBeVisible();
   await assertFits(second);
   if(q<=20)await second.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button').nth(2).click();
   else await second.locator('section textarea:visible').fill('Synthetic purpose reflection for isolated browser proof.');
   await second.getByRole('button',{name:q===25?'Submit Purpose Assessment':'Next question'}).click();
 }
 await second.waitForURL('**/excellence/purpose/evidence');
 await second.locator('input[type=file]').setInputFiles({name:'synthetic-purpose.txt',mimeType:'text/plain',buffer:Buffer.alloc(15*1024*1024, 83)});
 await second.getByRole('button',{name:'Upload 1 document'}).click();
 await expect(second.locator('.evidence-list').getByText('synthetic-purpose.txt',{exact:true})).toBeVisible({timeout:35000});
 const stored=await sie.query('SELECT e.id,octet_length(e.file_data) AS bytes, encode(sha256(e.file_data),$2) AS hash FROM purpose_evidence e JOIN purpose_assessments a ON a.id=e.purpose_assessment_id WHERE a.organisation_id=$1',[organisation.organisation_id,'hex']);
 expect(stored.rows).toEqual([{id:expect.any(String),bytes:15*1024*1024,hash:createHash('sha256').update(Buffer.alloc(15*1024*1024,83)).digest('hex')}]);
 await second.getByRole('button',{name:'Finish evidence step'}).click();
 await expect(second.getByRole('heading',{name:'Your Purpose materials are ready for MSI review.'})).toBeVisible();
 expect((await response(b,'/excellence/api/purpose')).status()).toBe(403);
 const evidencePath='/excellence/api/staff/evidence/'+stored.rows[0].id;
 expect((await response(b,evidencePath)).status()).toBe(403);
 const download=await response(staffPage,evidencePath);
 expect(download.status()).toBe(200);
 expect(createHash('sha256').update(await download.body()).digest('hex')).toBe(stored.rows[0].hash);
 await staff.close();
 console.log('PASS Purpose assessment, byte-for-byte 15 MiB upload, completed evidence, and denied second-account access');
 await second.goto(base+'/excellence/data/assessment');
 await second.getByRole('button',{name:/Explore the sections/}).click();
 for(let q=1;q<=25;q++){
   await expect(second.getByRole('navigation',{name:'Assessment navigation'}).getByRole('button').last()).toBeEnabled();
   const begin=second.getByRole('button',{name:/Begin section/});
   if(await begin.isVisible())await begin.click();
   await expect(second.getByText('Question '+q+' of 25',{exact:true})).toBeVisible();
   await assertFits(second);
   if(q<=20)await second.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button').nth(2).click();
   else await second.locator('section textarea:visible').fill('Synthetic data reflection for isolated browser proof.');
   await second.getByRole('button',{name:q===25?/Complete Data Assessment/:/Next question/}).click();
 }
 await second.waitForURL('**/excellence/dashboard');
 expect((await json(second,'/excellence/api/data')).workspace.status).toBe('complete');
 expect((await response(b,'/excellence/api/data')).status()).toBe(403);
 console.log('PASS Data Diagnostic completed in the browser and denied second-account access');
 if(evidence)await capture(second,'/excellence/dashboard','workspace-dashboard.png');
 const forbidden=await b.request.post(base+'/excellence/api/account-context',{headers:{origin:base},data:{contextId:organisation.organisation_id}});
 expect(forbidden.ok()).toBe(false);

 await second.goto(base+'/excellence/account');
 const mailBefore=(await fs.readFile('/tmp/sie-browser-outbox.jsonl','utf8')).trim().split('\n').length;
 await second.locator('.account-invitations input[name=email]').fill(accountB);
 await second.getByRole('button',{name:'Create invitation link'}).click();
 const invite=second.getByRole('textbox',{name:'Secure invitation link'});
 await expect(invite).toBeVisible();
 await expect(second.locator('.account-invitations input[name=email]')).toHaveValue('');
 const inviteLink=await invite.inputValue();
 expect(new URL(inviteLink).origin).toBe(base);
 await b.goto(inviteLink);
 await b.getByRole('button',{name:/Join .* workspace/}).click();
 await b.waitForURL('**/excellence/dashboard');
 expect((await response(b,pdf)).status()).toBe(404);
 const memberPage=await bctx.newPage();
 await memberPage.goto(base+'/excellence/account');
 await expect(memberPage.getByRole('heading',{name:'Your account.'})).toBeVisible();
 await expect(memberPage.getByRole('button',{name:'Create invitation link'})).toHaveCount(0);
 await memberPage.close();
 const ownerOnly=await b.request.post(base+'/excellence/api/account/invitations',{headers:{origin:base},data:{email:'third@example.invalid'}});
 expect(ownerOnly.ok()).toBe(false);
 expect((await fs.readFile('/tmp/sie-browser-outbox.jsonl','utf8')).trim().split('\n').length).toBe(mailBefore);
 console.log('PASS Purpose/Data authorised entry and invitations without real sends or inherited private reports');
 await second.goto(base+'/account');await expect(second.getByRole('link',{name:'Open your Excellence workspace'})).toBeVisible();
 await second.goto(base+'/pricing');await expect(second.getByText('Advanced AI',{exact:true}).first()).toBeVisible();
 await expect(second.getByText('Ultimate AI',{exact:true}).first()).toBeVisible();
 await expect(second.getByText('Human Intelligence',{exact:true}).first()).toBeVisible();
 console.log('PASS existing paid tier labels');
 await second.goto(base+'/review');await expect(second.locator('#first-review-title')).toBeVisible();
 await second.goto(base+'/excellence/account');await second.getByRole('link',{name:'Manage sign-in and sign out'}).click();
 await second.getByRole('button',{name:'Log out',exact:true}).click();
 await expect.poll(async()=>(await response(second,'/excellence/api/assessment-draft')).status()).toBe(401);
 await second.goto(base+'/excellence/dashboard');
 await second.waitForURL('**/login?next=*');
 console.log('PASS original report review entry and MID sign-out revoke Excellence access');
 expect(errors).toEqual([]);
 }finally{if(broker)await new Promise(resolve=>broker.close(resolve));await sie.end();if(mobileBrowser!==browser)await mobileBrowser.close();await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
