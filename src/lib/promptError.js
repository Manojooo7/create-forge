export class ExitPromptError extends Error {
  constructor(message = 'User cancelled') {
    super(message);
    this.name = 'ExitPromptError';
  }
}