import AIProviderPort from '../ports/AIProviderPort.interface.js';
import { generateAnthropic } from '../providers/anthropic.provider.js';
export class AnthropicAdapter extends AIProviderPort {
  constructor(defaultModel = 'claude-3-5-haiku-latest') { super('anthropic', defaultModel); }
  async generate({ prompt, systemInstruction = '', model = undefined }) {
    return generateAnthropic({ prompt, systemInstruction, model: model || this.defaultModel });
  }
}
export default AnthropicAdapter;
