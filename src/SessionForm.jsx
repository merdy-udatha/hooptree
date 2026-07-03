import { useState } from 'react';

export default function SessionForm({ onSubmit, isLoading }) {
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSubmit(trimmed);
    setText('');
  }

  return (
    <form className="session-form" onSubmit={handleSubmit}>
      <label htmlFor="session-summary">Session Notes</label>
      <textarea
        id="session-summary"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="e.g. worked on release, really consistent today"
        rows={4}
        disabled={isLoading}
      />
      <button type="submit" disabled={isLoading || !text.trim()}>
        {isLoading ? 'Analyzing...' : 'Log Session'}
      </button>
    </form>
  );
}
