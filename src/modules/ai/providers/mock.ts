import type { AiProvider, GenerateParams, GenerateResult } from '../provider';
import { estimateTokens } from '../provider';

/**
 * Deterministic stand-in used when no AI key is configured and in tests.
 * Produces SAFE, non-fabricating replies grounded only in what the customer
 * wrote — it never invents history. The UI labels these as basic replies so
 * customers aren't misled into thinking a full AI is responding (spec §55).
 */
export class MockProvider implements AiProvider {
  readonly name = 'mock';

  async generate(params: GenerateParams): Promise<GenerateResult> {
    const start = Date.now();
    const text = params.json ? JSON.stringify(this.structured(params)) : this.message(params);
    return {
      text,
      model: params.model,
      promptTokens: estimateTokens(params.system + params.user),
      completionTokens: estimateTokens(text),
      latencyMs: Date.now() - start,
      usedFallback: true,
    };
  }

  /**
   * Respond to the customer's OWN words. Coaching prompts wrap the message as
   * `Customer message: "..."` followed by background context; matching on the
   * whole prompt made every reply identical (regression).
   */
  private message(params: GenerateParams): string {
    const quoted = /Customer message: "([\s\S]*?)"\./.exec(params.user);
    if (quoted) return coachReply(quoted[1]);

    const u = params.user.toLowerCase();
    if (u.includes('missed')) {
      return "I noticed today's commitment didn't happen. That's okay — what got in the way? Understanding it helps us adjust.";
    }
    if (u.includes('completed') || u.includes('done')) {
      return 'Nice work following through today. Consistency like this is how the discipline gets built.';
    }
    return "What's the one action you want to commit to today?";
  }

  private structured(params: GenerateParams): unknown {
    if (params.user.toLowerCase().includes('decompose')) {
      return {
        milestones: ['Define a clear starting point', 'Build a weekly routine', 'Reach the target'],
        firstCommitment: 'Complete one small action in the next 24 hours.',
      };
    }
    return { message: this.message(params) };
  }
}

/** Keyword-based reply to a coaching message. Exported for tests. */
export function coachReply(raw: string): string {
  const m = raw.toLowerCase();
  const has = (re: RegExp) => re.test(m);

  if (has(/\b(tired|exhausted|fatigue|no energy|sleep)/)) {
    return "Low energy is real. What's the smallest version of today's commitment you could still do — even five minutes? Small wins on tired days protect the habit.";
  }
  if (has(/\b(motivat|don'?t feel like|lazy|unmotivated)/)) {
    return "Motivation comes and goes; commitments are what carry you through. When you started, why did this goal matter to you? Let's anchor today's action to that.";
  }
  if (has(/\b(skip|skipped|missed|didn'?t|failed|blew it)/)) {
    return "One miss doesn't undo your progress. What got in the way this time? If we can name it, we can plan around it next time.";
  }
  if (has(/\b(time|busy|schedule|work)/)) {
    return 'When in your day is time most reliably free? A commitment placed there is far more likely to happen than one squeezed in after everything else.';
  }
  if (has(/\b(did it|done|finished|completed|great|good|proud)/)) {
    return "That's worth acknowledging — you followed through. What helped today that you could repeat tomorrow?";
  }
  if (has(/\b(stress|anxious|overwhelm|sad|down)/)) {
    return "That sounds heavy. Be kind to yourself today — a lighter commitment is fine. If these feelings persist, talking to a professional can really help.";
  }
  if (m.trim().endsWith('?')) {
    return "Good question. What do you think the first small step would be? I'll help you turn it into a commitment.";
  }
  return "Thanks for sharing that. What's one concrete action you can commit to today that moves you forward?";
}
