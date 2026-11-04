import {copyFile, chmod} from 'node:fs/promises';
import {constants} from 'node:fs';
import {fileURLToPath} from 'node:url';
const source=fileURLToPath(new URL('../.env.example',import.meta.url));
const destination=fileURLToPath(new URL('../.env',import.meta.url));
try {
  await copyFile(source,destination,constants.COPYFILE_EXCL);
  await chmod(destination,0o600);
  console.log('已创建本地 .env。请填写你自己的模型密钥，再运行 npm run config:check。');
} catch(error) {
  if(error.code!=='EEXIST')throw error;
  console.log('.env 已存在，保留原配置。');
}
