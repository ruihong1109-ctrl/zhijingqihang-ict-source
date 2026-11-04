import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openLocalDatabase} from '../platform/local-db.mjs';

test('hosted additive migrations preserve v12 records and seed drafts without publishing or overwriting edits',async()=>{
 const db=await openLocalDatabase(':memory:',{migrate:false});
 try{
  const journal=JSON.parse(await readFile(new URL('../hosting/drizzle/meta/_journal.json',import.meta.url),'utf8'));
  const apply=async entry=>db.exec(await readFile(new URL(`../hosting/drizzle/${entry.tag}.sql`,import.meta.url),'utf8'));
  for(const entry of journal.entries.filter(e=>e.idx<2))await apply(entry);
  await db.prepare("INSERT INTO users(id,auth_provider,site_subject,email,name,created_at,updated_at) VALUES('legacy-user','sites','legacy-site','legacy@example.test','原用户','2026-10-10','2026-10-10')").run();
  await db.prepare("INSERT INTO enrollments(user_id,course_id,state_json,revision,created_at,updated_at) VALUES('legacy-user','ai-pm',?,7,'2026-10-10','2026-10-10')").bind(JSON.stringify({notes:'原有作品必须保留'})).run();
  const additions=journal.entries.filter(e=>e.idx>=2);assert.ok(additions.length>=4);
  for(const entry of additions)await apply(entry);
  const row=await db.prepare("SELECT * FROM enrollments WHERE user_id='legacy-user'").first();
  assert.equal(row.revision,7);assert.equal(JSON.parse(row.state_json).notes,'原有作品必须保留');
  assert.equal((await db.prepare('SELECT count(*) AS n FROM exam_questions').first()).n,24);
  assert.equal((await db.prepare("SELECT count(*) AS n FROM exam_questions WHERE status='published'").first()).n,0);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM exam_reviews').first()).n,0);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM report_jobs').first()).n,0);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM role_attempts').first()).n,0);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM news_training').first()).n,0,'old learners are not automatically enrolled in the new case');
  await db.prepare("INSERT INTO news_training(user_id,state_json,revision,created_at,updated_at) VALUES('legacy-user',?,3,'2026-10-14','2026-10-14')").bind(JSON.stringify({caseId:'ai-news-assistant',docs:{prd:'新案例的独立草稿'}})).run();
  await db.prepare("INSERT INTO news_tasks(id,user_id,config_json,fingerprint,status,next_run_at,created_at,updated_at) VALUES('task','legacy-user','{}','test-plan','paused','2026-10-15','2026-10-14','2026-10-14')").run();
  const q=await db.prepare('SELECT * FROM exam_questions LIMIT 1').first();
  await db.prepare('UPDATE exam_questions SET status=? WHERE id=?').bind('rejected',q.id).run();
  for(const entry of additions)await apply(entry);
  assert.equal((await db.prepare("SELECT status FROM news_tasks WHERE id='task'").first()).status,'paused','migration replay preserves the learner task');
  const news=await db.prepare("SELECT * FROM news_training WHERE user_id='legacy-user'").first();
  assert.equal(news.revision,3);assert.equal(JSON.parse(news.state_json).docs.prd,'新案例的独立草稿');
  assert.equal((await db.prepare("SELECT state_json FROM enrollments WHERE user_id='legacy-user'").first()).state_json,row.state_json,'new case and migration replay do not change the old project');
  assert.equal((await db.prepare('SELECT status FROM exam_questions WHERE id=?').bind(q.id).first()).status,'rejected');
  assert.equal((await db.prepare('SELECT count(*) AS n FROM users').first()).n,1,'no fake staff created');
 }finally{db.close();}
});
