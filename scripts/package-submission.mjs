import {execFileSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkTrackedSource} from './source-safety.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.resolve(process.argv[2]||path.join(root,'.tmp/职场前传_完整源码.zip'));
const dirty=execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:root,encoding:'utf8'}).trim();
if(dirty)throw new Error('请先提交源码修改，再从确定的提交生成交付包。');
const report=await checkTrackedSource(root);
if(report.issues.length){console.error(JSON.stringify(report,null,2));throw new Error('源码检查未通过。');}
await mkdir(path.dirname(output),{recursive:true});
execFileSync('git',['archive','--format=zip','--prefix=03_完整源码/',`--output=${output}`,'HEAD'],{cwd:root});
const commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const bytes=await readFile(output),sha256=createHash('sha256').update(bytes).digest('hex');
await writeFile(`${output}.sha256`,`${sha256}  ${path.basename(output)}\n`);
await writeFile(`${output}.json`,JSON.stringify({commit,sha256,bytes:bytes.length,folder:'03_完整源码',checkedFiles:report.checkedFiles},null,2)+'\n');
console.log(JSON.stringify({output,commit,sha256,bytes:bytes.length},null,2));
