export function StreamingIndicator() {
  return (
    <span
      className="inline-block w-[2px] h-[1.1em] bg-primary ml-0.5 align-text-bottom animate-[cursor-blink_1s_step-end_infinite]"
      aria-label="Generating response"
    />
  );
}
