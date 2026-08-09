import { Inject, Injectable } from '@nestjs/common';
import {
  DialogueState,
  SessionEvent,
  TurnResultDto,
} from '@nexa/shared';
import { ConversationStore } from '../infrastructure/conversation.store';
import { LLM_CLIENT, ILlmClient, LlmMessage } from '../llm/llm.types';
import { ToolExecutor } from '../tools/tool.executor';
import { ToolRegistry } from '../tools/tool.registry';
import { SYSTEM_PROMPT } from '../prompt/system.prompt';
import { stripEmojis } from '../prompt/strip-emojis';
import { DialogueStore } from './dialogue.store';
import { SlotFillingEngine } from './slot-filling.engine';
import {
  getSlotPolicy,
  humanToolLabel,
  isSlottableTool,
} from './slot-policies';
import {
  event,
  resetDialogue,
  stateEvent,
  touch,
} from './session.events';

const MAX_TOOL_ITERATIONS = 5;

export type TurnEventSink = (ev: SessionEvent) => void;

@Injectable()
export class ConversationManager {
  constructor(
    @Inject(LLM_CLIENT) private readonly llm: ILlmClient,
    private readonly toolRegistry: ToolRegistry,
    private readonly toolExecutor: ToolExecutor,
    private readonly conversationStore: ConversationStore,
    private readonly dialogueStore: DialogueStore,
    private readonly slots: SlotFillingEngine,
  ) {}

  async applyTurn(
    text: string,
    conversationId?: string,
    onEvent?: TurnEventSink,
  ): Promise<TurnResultDto> {
    const events: SessionEvent[] = [];
    const emit: TurnEventSink = (ev) => {
      events.push(ev);
      onEvent?.(ev);
    };

    emit(stateEvent('Thinking', 'Pensando…'));

    const id = await this.resolveConversationId(conversationId);
    let dialogue = await this.dialogueStore.get(id);
    dialogue = touch({
      ...dialogue,
      conversationId: id,
      lastUserMessage: text,
    });

    await this.conversationStore.appendMessage(id, {
      role: 'USER',
      content: text,
    });

    let result: TurnResultDto;

    if (
      dialogue.phase === 'collecting_slots' &&
      dialogue.pendingTool &&
      isSlottableTool(dialogue.pendingTool)
    ) {
      result = await this.continueSlotFilling(id, text, dialogue, emit);
    } else {
      result = await this.runOpenTurn(id, text, dialogue, emit);
    }

    emit(
      event('assistant.final', {
        reply: result.reply,
        dialogueState: result.dialogueState,
      }),
    );
    emit(
      event('dialogue.updated', { dialogueState: result.dialogueState }),
    );

    return {
      conversationId: result.conversationId,
      reply: result.reply,
      dialogueState: result.dialogueState,
      events,
    };
  }

  private async continueSlotFilling(
    conversationId: string,
    text: string,
    dialogue: DialogueState,
    emit: TurnEventSink,
  ): Promise<TurnResultDto> {
    const toolName = dialogue.pendingTool!;
    const collected = this.slots.mergeUtterance(
      toolName,
      dialogue.collectedArguments,
      text,
    );
    const missing = this.slots.missingArguments(toolName, collected);

    if (missing.length > 0) {
      const reply = stripEmojis(this.slots.promptFor(toolName, missing[0]));
      const next = touch({
        ...dialogue,
        phase: 'collecting_slots',
        currentIntent: toolName,
        pendingTool: toolName,
        collectedArguments: collected,
        missingArguments: missing,
        lastAssistantMessage: reply,
        toolExecutionState: 'idle',
      });
      await this.dialogueStore.save(next);
      await this.conversationStore.appendMessage(conversationId, {
        role: 'ASSISTANT',
        content: reply,
      });
      return {
        conversationId,
        reply,
        dialogueState: next,
        events: [],
      };
    }

    return this.executePendingTool(conversationId, toolName, collected, emit);
  }

  private async executePendingTool(
    conversationId: string,
    toolName: string,
    args: Record<string, unknown>,
    emit: TurnEventSink,
  ): Promise<TurnResultDto> {
    emit(
      event('tool.started', {
        state: 'ExecutingTool',
        toolName,
        label: `${humanToolLabel(toolName)}…`,
      }),
    );
    emit(stateEvent('ExecutingTool', `${humanToolLabel(toolName)}…`));

    const running = touch({
      ...resetDialogue(conversationId),
      phase: 'ready_to_execute',
      currentIntent: toolName,
      pendingTool: toolName,
      collectedArguments: args,
      missingArguments: [],
      toolExecutionState: 'running',
      lastUserMessage: null,
    });
    await this.dialogueStore.save(running);

    const execution = await this.toolExecutor.execute(toolName, args);
    const toolContent = JSON.stringify(execution);

    const toolCallId = `slot_${toolName}_${Date.now()}`;
    await this.conversationStore.appendMessage(conversationId, {
      role: 'ASSISTANT',
      content: JSON.stringify({ tool_calls: [{ name: toolName, arguments: args }] }),
      toolName,
      toolCallId,
    });
    await this.conversationStore.appendMessage(conversationId, {
      role: 'TOOL',
      content: toolContent,
      toolName,
      toolCallId,
    });

    emit(
      event('tool.finished', {
        toolName,
        label: execution.ok
          ? `${humanToolLabel(toolName)} listo`
          : `Error en ${toolName}`,
      }),
    );

    emit(stateEvent('Thinking', 'Pensando…'));
    const reply = stripEmojis(
      await this.confirmToolResult(conversationId, toolName, execution),
    );

    const next = touch({
      ...resetDialogue(conversationId),
      lastAssistantMessage: reply,
      toolExecutionState: execution.ok ? 'succeeded' : 'failed',
      lastToolError: execution.ok ? undefined : execution.error,
    });
    await this.dialogueStore.save(next);
    await this.conversationStore.appendMessage(conversationId, {
      role: 'ASSISTANT',
      content: reply,
    });

    return {
      conversationId,
      reply,
      dialogueState: next,
      events: [],
    };
  }

  private async runOpenTurn(
    conversationId: string,
    _text: string,
    dialogue: DialogueState,
    emit: TurnEventSink,
  ): Promise<TurnResultDto> {
    const history = await this.conversationStore.listMessages(conversationId);
    const dialogueContext = this.buildDialogueContext(dialogue);
    const messages: LlmMessage[] = [
      { role: 'system', content: `${SYSTEM_PROMPT}\n\n${dialogueContext}` },
      ...history
        .filter(
          (m) => m.role === 'USER' || m.role === 'ASSISTANT' || m.role === 'TOOL',
        )
        .map((m) => this.toLlmMessage(m)),
    ];

    const tools = this.toolRegistry.listDefinitions();

    try {
      for (let i = 0; i < MAX_TOOL_ITERATIONS; i++) {
        const response = await this.llm.chat({ messages, tools });

        if (
          response.finishReason === 'tool_calls' &&
          response.message.tool_calls?.length
        ) {
          const call = response.message.tool_calls[0];
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(call.function.arguments || '{}') as Record<
              string,
              unknown
            >;
          } catch {
            args = {};
          }

          if (isSlottableTool(call.function.name)) {
            const missing = this.slots.missingArguments(
              call.function.name,
              args,
            );
            if (missing.length > 0) {
              const reply = stripEmojis(
                this.slots.promptFor(call.function.name, missing[0]),
              );
              const next = touch({
                ...dialogue,
                phase: 'collecting_slots',
                currentIntent: call.function.name,
                pendingTool: call.function.name,
                collectedArguments: args,
                missingArguments: missing,
                lastAssistantMessage: reply,
                toolExecutionState: 'idle',
              });
              await this.dialogueStore.save(next);
              await this.conversationStore.appendMessage(conversationId, {
                role: 'ASSISTANT',
                content: reply,
              });
              return {
                conversationId,
                reply,
                dialogueState: next,
                events: [],
              };
            }
          }

          // Persist assistant tool_calls for coherent history
          await this.conversationStore.appendMessage(conversationId, {
            role: 'ASSISTANT',
            content: response.message.content?.trim() || '',
            toolName: call.function.name,
            toolCallId: call.id,
          });

          messages.push(response.message);

          for (const toolCall of response.message.tool_calls) {
            let toolArgs: unknown = {};
            try {
              toolArgs = JSON.parse(toolCall.function.arguments || '{}');
            } catch {
              toolArgs = {};
            }

            emit(
              event('tool.started', {
                state: 'ExecutingTool',
                toolName: toolCall.function.name,
                label: `${humanToolLabel(toolCall.function.name)}…`,
              }),
            );
            emit(
              stateEvent(
                'ExecutingTool',
                `${humanToolLabel(toolCall.function.name)}…`,
              ),
            );

            const execution = await this.toolExecutor.execute(
              toolCall.function.name,
              toolArgs,
            );
            const toolContent = JSON.stringify(execution);

            await this.conversationStore.appendMessage(conversationId, {
              role: 'TOOL',
              content: toolContent,
              toolName: toolCall.function.name,
              toolCallId: toolCall.id,
            });

            emit(
              event('tool.finished', {
                toolName: toolCall.function.name,
              }),
            );

            messages.push({
              role: 'tool',
              content: toolContent,
              tool_name: toolCall.function.name,
              tool_call_id: toolCall.id,
            });
          }

          emit(stateEvent('Thinking', 'Pensando…'));
          continue;
        }

        const reply = stripEmojis(
          response.message.content?.trim() ||
            'No pude generar una respuesta en este momento.',
        );

        emit(event('assistant.delta', { delta: reply }));

        const next = touch({
          ...resetDialogue(conversationId),
          lastAssistantMessage: reply,
        });
        await this.dialogueStore.save(next);
        await this.conversationStore.appendMessage(conversationId, {
          role: 'ASSISTANT',
          content: reply,
        });

        return {
          conversationId,
          reply,
          dialogueState: next,
          events: [],
        };
      }
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'Unknown LLM error';
      emit(event('error', { message: detail }));
      throw error;
    }

    const reply =
      'Se alcanzó el límite de pasos con herramientas. Intenta reformular tu solicitud.';
    const next = touch({
      ...resetDialogue(conversationId),
      lastAssistantMessage: reply,
    });
    await this.dialogueStore.save(next);
    await this.conversationStore.appendMessage(conversationId, {
      role: 'ASSISTANT',
      content: reply,
    });
    return {
      conversationId,
      reply,
      dialogueState: next,
      events: [],
    };
  }

  private async confirmToolResult(
    conversationId: string,
    toolName: string,
    execution: { ok: boolean; result?: unknown; error?: string },
  ): Promise<string> {
    if (!execution.ok) {
      return `No pude completar la acción (${toolName}): ${execution.error ?? 'error desconocido'}.`;
    }

    const policy = getSlotPolicy(toolName);
    if (toolName === 'tasks.create') {
      const title =
        typeof (execution.result as { title?: string })?.title === 'string'
          ? (execution.result as { title: string }).title
          : 'la tarea';
      return `Listo. Ya quedó creada: ${title}.`;
    }
    if (toolName === 'reminders.create') {
      const title =
        typeof (execution.result as { title?: string })?.title === 'string'
          ? (execution.result as { title: string }).title
          : 'el recordatorio';
      return `Listo. Ya quedó el recordatorio: ${title}.`;
    }

    void policy;
    void conversationId;
    return 'Listo. Ya quedó hecho.';
  }

  private buildDialogueContext(dialogue: DialogueState): string {
    return [
      'Dialogue state (authoritative; do not re-ask known slots):',
      `- phase: ${dialogue.phase}`,
      `- pendingTool: ${dialogue.pendingTool ?? 'none'}`,
      `- collected: ${JSON.stringify(dialogue.collectedArguments)}`,
      `- missing: ${JSON.stringify(dialogue.missingArguments)}`,
      'Never use emojis. Prefer short clarifying questions when slots are missing instead of inventing values.',
    ].join('\n');
  }

  private async resolveConversationId(
    conversationId?: string,
  ): Promise<string> {
    if (!conversationId) {
      const created = await this.conversationStore.createConversation();
      return created.id;
    }
    await this.conversationStore.getConversation(conversationId);
    return conversationId;
  }

  private toLlmMessage(message: {
    role: string;
    content: string;
    toolName: string | null;
    toolCallId: string | null;
  }): LlmMessage {
    if (message.role === 'TOOL') {
      return {
        role: 'tool',
        content: message.content,
        tool_name: message.toolName ?? undefined,
        tool_call_id: message.toolCallId ?? undefined,
      };
    }

    return {
      role: message.role === 'USER' ? 'user' : 'assistant',
      content:
        message.role === 'ASSISTANT'
          ? stripEmojis(message.content)
          : message.content,
    };
  }
}
