import { useState } from 'react';
import SkillTree from './SkillTree.jsx';
import SessionForm from './SessionForm.jsx';
import { initialTree } from './data.js';
import './App.css';

function applyLevelUpdates(tree, levelUpdates) {
  if (!levelUpdates || levelUpdates.length === 0) return tree;
  const updatesById = new Map(levelUpdates.map((update) => [update.nodeId, update.suggestedLevel]));
  return tree.map((node) =>
    updatesById.has(node.id) ? { ...node, level: updatesById.get(node.id) } : node
  );
}

export default function App() {
  const [tree, setTree] = useState(initialTree);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSessionSubmit(coachSummary) {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentTree: tree, coachSummary }),
      });

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      const { level_updates, new_node_suggestion } = await response.json();

      setTree((prevTree) => {
        let nextTree = applyLevelUpdates(prevTree, level_updates);
        if (new_node_suggestion) {
          nextTree = [...nextTree, { ...new_node_suggestion, level: 0 }];
        }
        return nextTree;
      });
    } catch {
      setError('Could not analyze the session note. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>HoopTree</h1>
        <p className="subtitle">Basketball Skill Progression Dashboard</p>
      </header>

      <SkillTree nodes={tree} />

      <SessionForm onSubmit={handleSessionSubmit} isLoading={isLoading} />

      {isLoading && <p className="status-message">Analyzing session note...</p>}
      {error && <p className="status-message status-error">{error}</p>}
    </div>
  );
}
