import test from 'node:test';
import assert from 'node:assert/strict';
import {safeNext,entryDecision,finishDestination,headerModule} from '../dist/platform-entry.js';

test('news training retains its own destination through login and optional onboarding',()=>{
 assert.equal(safeNext('news-training'),'news-training');
 assert.equal(entryDecision({route:'news-training'}).route,'login?next=news-training');
 assert.equal(entryDecision({route:'login?next=news-training',user:{id:'first',profile:{}}}).route,'onboarding?next=news-training');
 assert.equal(finishDestination('news-training','careers').route,'news-training');
 assert.equal(entryDecision({route:'login?next=news-training',user:{id:'returning',profile:{onboardingVersion:1}}}).route,'news-training');
 assert.equal(headerModule('news-training'),'training');
 for(const next of ['https://evil.invalid/platform-news.html','//evil.invalid','news-training/../login','news-training%2f..%2flogin','news-training#https://evil.invalid'])assert.equal(safeNext(next),'home');
});
