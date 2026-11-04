import {modelProviderSettings} from '../platform/model-provider.mjs';
try {
  const {provider,model}=modelProviderSettings(process.env);
  console.log(`模型配置：${provider} / ${model}；密钥已配置（不显示内容）。`);
  console.log('这里只检查配置格式，不发送模型请求、不产生调用费用。');
} catch(error) {
  console.error(`模型配置未就绪：${error.code||'CONFIG_INVALID'}。请检查 .env 中相应的密钥、模型和地址。`);
  process.exitCode=1;
}
