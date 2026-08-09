export const VOICE_PROVIDER = Symbol('VOICE_PROVIDER');

export interface VoiceSynthesizeInput {
  text: string;
}

export interface VoiceSynthesizeResult {
  audio: Buffer;
  mimeType: string;
}

export interface VoiceProvider {
  synthesize(input: VoiceSynthesizeInput): Promise<VoiceSynthesizeResult>;
  synthesizeStream?(text: string): Promise<{
    response: Response;
    sampleRate: number;
  }>;
}
