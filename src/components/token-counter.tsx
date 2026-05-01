interface TokenUsage {
  tokens_prompt: number;
  tokens_completion: number;
  tokens_total: number;
}

export function TokenCounter({ usage }: { usage: TokenUsage }) {
  return (
    <div className="flex gap-3 text-xs text-muted border-t border-border pt-2 mt-2">
      <span>↑ {usage.tokens_prompt}</span>
      <span>↓ {usage.tokens_completion}</span>
      <span>Σ {usage.tokens_total}</span>
    </div>
  );
}
