import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveModelFallback,attachModelFallback} from '../src/model-fallback.js';

function fixture() {
 const hooks=new Map(), requests=[],warnings=[];
 let settings={writerProvider:'new',writerModel:'current',supervisorProvider:'review',supervisorModel:'current'};
 const ctx={llm:{async resolveCallConfig(config){requests.push(config);if(config.provider==='removed'||config.model==='retired')throw Object.assign(new Error('model unavailable'),{code:'MODEL_NOT_FOUND'});}},logger:{warn:message=>warnings.push(message)}};
 const agent={model:{current:()=>({provider:'old',model:'retired'})},inbox:{nextStep:[],nextTurn:[]},session:{id:'bound',header:{cwd:'/workspace'}},ctx:{on(name,handler){hooks.set(name,handler);return()=>hooks.delete(name);}}};
 const service={sessionBinding:()=>({role:'investigate'}),store:{settings:()=>settings}};
 return {ctx,agent,service,hooks,requests,warnings,settings:value=>settings=value};
}
test('valid choice stays; removed providers, retired models and invalid options resolve against current defaults',async()=>{
 const f=fixture(),defaults=()=>({provider:'new',model:'current'}),valid={provider:'original',model:'valid',reasoningEffort:'high'};
 assert.equal(await resolveModelFallback(f.ctx,valid,defaults),valid);
 for(const config of [{provider:'removed',model:'valid'},{provider:'original',model:'retired'},{}])assert.deepEqual(await resolveModelFallback(f.ctx,config,defaults),defaults());
 await assert.rejects(resolveModelFallback(f.ctx,{provider:'removed',model:'old'},()=>({provider:'new',model:'retired'})),/全局默认模型不可用/);
 const controller=new AbortController();controller.abort(new Error('cancelled'));
 await assert.rejects(resolveModelFallback(f.ctx,{provider:'removed',model:'old'},defaults,controller.signal),/cancelled/);
});
test('fallback does not consume queued human input or retry a cancelled request', async () => {
 const f = fixture(), stop = attachModelFallback(f.ctx, f.agent, f.service);
 const request = signal => f.hooks.get('agent/request')({turn:1, signal}, async () => f.agent.model.current());
 f.agent.inbox.nextTurn.push({id:'human'});
 await assert.rejects(request(new AbortController().signal), /model unavailable/);
 assert.deepEqual(f.agent.inbox.nextTurn, [{id:'human'}]);
 f.agent.inbox.nextTurn.pop();
 await assert.rejects(request(AbortSignal.abort(new Error('cancelled'))), /cancelled/);
 stop();
 assert.equal(f.hooks.size, 0);
});
