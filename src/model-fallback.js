import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { modelRoute } from './model-selection.js';

const sameRoute = (left, right) => left.provider === right.provider && left.model === right.model;
async function defaultFailure(ctx, error) {
  const { LlmError } = await (ctx.loader ? ctx.loader.import('@deepseek-ai/dsh-llm') : import('@deepseek-ai/dsh-llm'));
  const failure = error.failure ?? error;
  return new LlmError(`看点什么全局默认模型不可用，请检查全局模型配置：${error.message}`, failure.code ?? 'MODEL_DEFAULT_UNAVAILABLE', {
    cause: error,
    ...(failure.status === undefined ? {} : { status: failure.status }),
    ...(failure.requestId === undefined ? {} : { requestId: failure.requestId }),
  });
}

export async function resolveModelFallback(ctx, config, defaults, signal) {
  try {
    if (!config.provider || !config.model) throw new Error('未选择提供商或模型');
    await ctx.llm.resolveCallConfig(config, signal);
    return config;
  } catch (error) {
    signal?.throwIfAborted();
    if (error.code === 'ABORTED') throw error;
    const fallback = defaults();
    try {
      if (!fallback.provider || !fallback.model) throw new Error('未选择全局提供商或模型');
      await ctx.llm.resolveCallConfig(fallback, signal);
    } catch (cause) { signal?.throwIfAborted(); throw await defaultFailure(ctx, cause); }
    ctx.logger?.warn(`看点什么模型 ${config.provider}/${config.model} 不可用，改用全局默认 ${fallback.provider}/${fallback.model}：${error.message}`);
    return fallback;
  }
}

// Alpha 3 fixes the model before assembly, including every retry in that step.
// Continue in a real turn so both request headers and the failed attempt survive.
const pending = new WeakMap();
export function pendingFallback(agent, turn) {
  const retry = pending.get(agent);
  return retry?.turn === turn ? retry.message.id : undefined;
}

export function attachModelFallback(ctx, agent, service) {
  let original, claimed = [];
  const capture = agent.ctx.on('agent/pre-step', (event, next) => {
    claimed = event.messages;
    return next();
  });
  const defaults = () => {
    const binding = service.sessionBinding(String(agent.session.id), agent.session.header.cwd);
    if (!binding) throw new Error('无法确认模型回退的会话绑定');
    return modelRoute(service.store.settings(), binding.role === 'supervisor');
  };
  async function recover(event, failure, uncommitted = []) {
    event.signal.throwIfAborted();
    const route = defaults();
    if (original || sameRoute(agent.model.current(), route)) throw await defaultFailure(ctx, failure);
    try {
      if (!route.provider || !route.model) throw new Error('未选择全局提供商或模型');
      await ctx.llm.resolveCallConfig(route, event.signal);
    } catch (error) {
      event.signal.throwIfAborted();
      throw await defaultFailure(ctx, error);
    }
    event.signal.throwIfAborted();
    if (agent.inbox.nextTurn.length || agent.inbox.nextStep.length) throw failure;
    const message = createUserMessage({
      source: { kind: 'dsh-message-console', form: 'instructions', purpose: 'model-fallback' },
      content: [{ type: 'text', text: '上一轮模型请求失败，已切换到全局默认模型。请继续未完成的任务，保留已完成的工具结果，不重复执行。' }],
    });
    pending.set(agent, { turn: event.turn, route, message, uncommitted });
    throw failure;
  }
  const request = agent.ctx.on('agent/request', async (event, next) => {
    const config = await next();
    try { await ctx.llm.resolveCallConfig(config, event.signal); }
    catch (error) { return recover(event, error, claimed); }
    return config;
  });
  const error = agent.ctx.on('agent/request-error', async (event, next) => {
    if (event.failure.code === 'ABORTED') return next();
    const { LlmError } = await ctx.loader.import('@deepseek-ai/dsh-llm');
    return recover(event, LlmError.fromFailure(event.failure));
  });
  const end = agent.ctx.on('session/event', (session, event) => {
    if (session.id !== agent.session.id || event.type !== 'turn/end') return;
    if (event.data.reason.kind !== 'error') pending.delete(agent);
    if (original) {
      const restore = original;
      queueMicrotask(() => agent.model.select(restore));
      original = undefined;
    }
  }, { prepend: true });
  const idle = agent.ctx.on('agent/status', ({ status }) => {
    const retry = pending.get(agent);
    if (status !== 'idle' || !retry) return;
    pending.delete(agent);
    original = agent.model.current();
    agent.model.select(retry.route);
    // Failed preparation can precede user/message persistence. Requeue only
    // the actual uncommitted inputs, never previously executed tool calls.
    for (const input of retry.uncommitted) agent.inject(input);
    agent.steer(retry.message);
  });
  return () => { pending.delete(agent); capture(); request(); error(); end(); idle(); };
}
