import { describe, it, expect } from 'vitest';
import { MockProvider, coachReply } from './mock';
import { PROMPTS } from '../prompts';

describe('MockProvider coaching (regression: every reply was identical)', () => {
  const provider = new MockProvider();
  const ask = async (message: string) => {
    const def = PROMPTS.coaching;
    const r = await provider.generate({
      model: 'm',
      system: def.system,
      user: def.build({ message, context: 'Current goal: Run a 5K' }),
    });
    return r.text;
  };

  it('replies to the customer message, not the background goal context', async () => {
    const replies = await Promise.all([
      ask('I feel tired today'),
      ask('How do I stay motivated?'),
      ask('I skipped my run'),
    ]);
    expect(new Set(replies).size).toBe(3);
    expect(replies[0]).toMatch(/energy/i);
    expect(replies[2]).toMatch(/miss/i);
  });

  it('never diagnoses; suggests a professional for persistent distress', () => {
    expect(coachReply('I feel anxious and overwhelmed')).toMatch(/professional/i);
  });
});
