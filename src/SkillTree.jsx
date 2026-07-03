import { useLayoutEffect, useRef, useState } from 'react';
import './SkillTree.css';

const LEVEL_COLORS = {
  0: '#9ca3af', // locked - gray
  1: '#facc15', // in progress - yellow
  2: '#86efac', // near mastery - light green
  3: '#166534', // mastered - dark green
};

const LEVEL_LABELS = {
  0: 'Locked',
  1: 'In Progress',
  2: 'Near Mastery',
  3: 'Mastered',
};

function groupNodesByDepth(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const depthCache = new Map();

  function depthOf(node) {
    if (depthCache.has(node.id)) return depthCache.get(node.id);
    const parent = node.parentId ? byId.get(node.parentId) : null;
    const depth = parent ? depthOf(parent) + 1 : 0;
    depthCache.set(node.id, depth);
    return depth;
  }

  const rows = [];
  nodes.forEach((node) => {
    const depth = depthOf(node);
    if (!rows[depth]) rows[depth] = [];
    rows[depth].push(node);
  });
  return rows;
}

export default function SkillTree({ nodes }) {
  const containerRef = useRef(null);
  const nodeRefs = useRef(new Map());
  const [lines, setLines] = useState([]);

  const rows = groupNodesByDepth(nodes);

  useLayoutEffect(() => {
    function recomputeLines() {
      const container = containerRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();

      const nextLines = nodes
        .filter((node) => node.parentId)
        .map((node) => {
          const childEl = nodeRefs.current.get(node.id);
          const parentEl = nodeRefs.current.get(node.parentId);
          if (!childEl || !parentEl) return null;
          const childRect = childEl.getBoundingClientRect();
          const parentRect = parentEl.getBoundingClientRect();
          return {
            id: node.id,
            x1: parentRect.left + parentRect.width / 2 - containerRect.left,
            y1: parentRect.bottom - containerRect.top,
            x2: childRect.left + childRect.width / 2 - containerRect.left,
            y2: childRect.top - containerRect.top,
          };
        })
        .filter(Boolean);

      setLines(nextLines);
    }

    recomputeLines();
    window.addEventListener('resize', recomputeLines);
    return () => window.removeEventListener('resize', recomputeLines);
  }, [nodes]);

  return (
    <div className="skill-tree-wrapper">
      <div className="skill-tree" ref={containerRef}>
        <svg className="skill-tree-lines">
          {lines.map((line) => (
            <line key={line.id} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} />
          ))}
        </svg>
        {rows.map((row, i) => (
          <div className="skill-tree-row" key={i}>
            {row.map((node) => (
              <div
                key={node.id}
                className="skill-node"
                style={{ backgroundColor: LEVEL_COLORS[node.level] }}
                title={LEVEL_LABELS[node.level]}
                ref={(el) => {
                  if (el) nodeRefs.current.set(node.id, el);
                  else nodeRefs.current.delete(node.id);
                }}
              >
                <span className="skill-node-name">{node.name}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="skill-tree-legend">
        {Object.entries(LEVEL_LABELS).map(([level, label]) => (
          <div className="legend-item" key={level}>
            <span className="legend-swatch" style={{ backgroundColor: LEVEL_COLORS[level] }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}
