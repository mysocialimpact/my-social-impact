const {chromium,expect}=require(process.cwd()+'/node_modules/@playwright/test');
const fs=require('node:fs/promises');
const {randomUUID}=require('node:crypto');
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
 await expect(page.locator('.header-auth')).toHaveText('My account');
 await page.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});
 await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
 await page.screenshot({path:evidence+'/'+filename,animations:'disabled'});
}
async function start(page){const b=page.getByRole('button',{name:/Start the assessment/});if(await b.isVisible())await b.click();}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
 const errors=[];
 async function trackedContext() {
   const context=await browser.newContext();
   context.on('page',page=>page.on('pageerror',error=>errors.push(error.message)));
   return context;
 }
 const sie=new Pool({connectionString:'postgresql://127.0.0.1:55417/sie_browser_synthetic'});
 try{
 const context=await trackedContext();
 const page=await context.newPage();page.setDefaultTimeout(15000);
 await page.goto(base+'/social-impact-excellence');
 await page.getByRole('link',{name:'Start or resume the Maturity Assessment'}).click();
 const firstLink=await signIn(page,accountA,destination);
 const a=await json(page,'/api/account');
 expect(a.user.email).toBe(accountA);
 await start(page);
 await expect(page.locator('#current-assessment-question')).toContainText('purpose and the impact');
 await page.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^2 /}).click();
 await page.getByRole('button',{name:/Next question/}).click();
 await expect(page.locator('#current-assessment-question')).toContainText('key stakeholders');
 await expect.poll(async()=>(await json(page,'/excellence/api/assessment-draft')).draft?.answers[0]).toBe(2);
 await page.getByRole('link',{name:'Save & exit'}).click();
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

 const bctx=await trackedContext(); const b=await bctx.newPage();b.setDefaultTimeout(15000);
 await b.goto(base+'/account');
 await b.getByRole('link',{name:'Open your Excellence workspace'}).click();
 await signIn(b,accountB,'/excellence/dashboard');
 expect((await json(b,'/api/account')).user.id).not.toBe(a.user.id);
 expect((await json(b,'/excellence/api/assessment-draft')).draft).toBeNull();
 await b.goto(base+destination);await start(b);
 await b.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^4 /}).click();
 await expect.poll(async()=>(await json(b,'/excellence/api/assessment-draft')).draft?.answers[0]).toBe(4);
 expect((await json(second,'/excellence/api/assessment-draft')).draft.answers[0]).toBe(2);
 const attack=await b.request.post(base+'/excellence/api/assessment-draft',{headers:{origin:'https://untrusted.example'},data:{}});
 expect(attack.status()).toBeGreaterThanOrEqual(400);
 console.log('PASS account entry, second-user isolation, replay and off-origin mutation denial');

 for(let question=2;question<=25;question++){
   await expect(second.locator('.snapshot-progress strong')).toHaveText(String(question).padStart(2,'0'));
   await second.getByRole('group',{name:'Select a score from 1 to 5'}).getByRole('button',{name:/^3 /}).click();
   await second.getByRole('button',{name:question===25?/Complete assessment/:/Next question/}).click();
 }
 await second.waitForURL(/\/excellence\/reports\/[a-z0-9-]+/,{timeout:30000});
 await expect(second.getByRole('heading',{name:'Your report is ready.'})).toBeVisible();
 const path=new URL(second.url()).pathname;
 const reportId=path.split('/').pop();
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

 const {rows:[organisation]}=await sie.query('SELECT om.organisation_id FROM organisation_members om JOIN users u ON u.id=om.user_id WHERE u.email=$1',[accountA]);
 for (const pillar of ['purpose','data']) {
   await sie.query("INSERT INTO organisation_pillars (organisation_id,pillar,active) VALUES($1,$2,true)",[organisation.organisation_id,pillar]);
 }
 const wrongWorkspace=await second.request.post(base+'/excellence/api/purpose',{headers:{origin:base},data:{organisationId:randomUUID(),action:'draft'}});
 expect(wrongWorkspace.status()).toBe(409);
 await second.goto(base+'/excellence/purpose/assessment');
 await second.getByLabel('Role',{exact:true}).fill('Synthetic impact lead');
 await second.getByRole('button',{name:/Save and continue/}).click();
 for(let section=1;section<=4;section++){
   await expect(second.locator('.purpose-tool-progress span')).toHaveText('Step '+(section+1)+' of 6');
   for(const group of await second.getByRole('radiogroup').all())await group.getByRole('radio').nth(2).click();
   await second.getByRole('button',{name:/Save and continue/}).click();
 }
 await expect(second.locator('.purpose-tool-progress span')).toHaveText('Step 6 of 6');
 for(const area of await second.locator('.purpose-open-question textarea').all())await area.fill('Synthetic purpose reflection for isolated browser proof.');
 await second.getByRole('button',{name:'Submit Purpose Assessment'}).click();
 await second.waitForURL('**/excellence/purpose/evidence');
 await second.locator('input[type=file]').setInputFiles({name:'synthetic-purpose.txt',mimeType:'text/plain',buffer:Buffer.from('Synthetic evidence for browser rehearsal only.')});
 await second.getByRole('button',{name:'Upload 1 document'}).click();
 await expect(second.getByText('synthetic-purpose.txt',{exact:true})).toBeVisible();
 await second.getByRole('button',{name:'Finish evidence step'}).click();
 await expect(second.getByRole('heading',{name:'Your Purpose materials are ready for MSI review.'})).toBeVisible();
 expect((await response(b,'/excellence/api/purpose')).status()).toBe(403);
 console.log('PASS Purpose assessment, real text upload, completed evidence, and denied second-account access');
 await second.goto(base+'/excellence/data/assessment');
 await second.getByRole('button',{name:/Explore the sections/}).click();
 for(let q=1;q<=25;q++){
   await expect(second.locator('.data-tool-progress span')).toHaveText(String(q).padStart(2,'0')+' / 25');
   const begin=second.getByRole('button',{name:/Begin section/});
   if(await begin.isVisible())await begin.click();
   if(q<=20)await second.getByRole('radio').nth(2).click();
   else await second.locator('.data-reflection-label textarea').fill('Synthetic data reflection for isolated browser proof.');
   await second.getByRole('button',{name:q===25?/Complete Data Assessment/:/Next Question/}).click();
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
 await b.goto(base+'/excellence/account');
 await expect(b.getByRole('button',{name:'Create invitation link'})).toHaveCount(0);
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
 }finally{await sie.end();await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
