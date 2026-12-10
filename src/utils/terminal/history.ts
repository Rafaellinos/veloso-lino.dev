/**
 * Histórico de comandos da sessão (só em memória), navegável com ↑ e ↓.
 */
export class CommandHistory {
  readonly #entries: string[] = [];
  /** Posição atual; igual a entries.length quando fora do histórico. */
  #cursor = 0;
  /** Texto que estava sendo digitado antes de navegar. */
  #draft = '';

  constructor(private readonly limit = 100) {}

  get entries(): readonly string[] {
    return this.#entries;
  }

  push(command: string): void {
    const value = command.trim();
    if (value && this.#entries.at(-1) !== value) {
      this.#entries.push(value);
      if (this.#entries.length > this.limit) this.#entries.shift();
    }
    this.reset();
  }

  /** Volta no histórico (↑). `current` é o texto atual do campo. */
  previous(current: string): string {
    if (this.#entries.length === 0) return current;
    if (this.#cursor === this.#entries.length) this.#draft = current;
    this.#cursor = Math.max(0, this.#cursor - 1);
    return this.#entries[this.#cursor] ?? current;
  }

  /** Avança no histórico (↓); ao passar do fim, devolve o rascunho. */
  next(): string {
    if (this.#cursor >= this.#entries.length) return this.#draft;
    this.#cursor += 1;
    return this.#cursor === this.#entries.length
      ? this.#draft
      : (this.#entries[this.#cursor] ?? '');
  }

  reset(): void {
    this.#cursor = this.#entries.length;
    this.#draft = '';
  }

  clear(): void {
    this.#entries.length = 0;
    this.reset();
  }
}
