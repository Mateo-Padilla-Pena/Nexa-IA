export const SPEECH_PROVIDER = Symbol('SPEECH_PROVIDER');

export interface SpeechTranscribeInput {
  buffer: Buffer;
  mimeType: string;
  filename?: string;
}

export interface SpeechTranscribeResult {
  text: string;
}

export interface SpeechProvider {
  transcribe(input: SpeechTranscribeInput): Promise<SpeechTranscribeResult>;
}
