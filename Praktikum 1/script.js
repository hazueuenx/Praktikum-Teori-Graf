function parseSequence(raw, delimiter) {
  if (!raw.trim()) return [];
  const parts = delimiter === " " ? raw.trim().split(/\s+/) : raw.split(delimiter);
  const nums = [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed === "") continue;
    const num = Number(trimmed);
    if (!Number.isNaN(num)) {
      nums.push(num);
    }
  }
  return nums;
}

function buildLmisTree(seq) {
  function buildNode(index, parentId, depth) {
    const isRoot = index === -1;
    const id = isRoot ? "root" : (parentId === "root" ? String(index) : `${parentId}-${index}`);
    const children = [];

    for (let nextIndex = index + 1; nextIndex < seq.length; nextIndex++) {
      if (isRoot || seq[nextIndex] > seq[index]) {
        children.push(buildNode(nextIndex, id, depth + 1));
      }
    }

    return {
      id,
      parentId,
      index: isRoot ? null : index,
      value: isRoot ? null : seq[index],
      label: isRoot ? "" : String(seq[index]),
      depth,
      children
    };
  }

  return buildNode(-1, null, 0);
}

function findLmisPaths(root) {
  let maxDepth = 0;
  let longestNodePaths = [];

  function dfs(node, currentPath) {
    currentPath.push(node);

    if (node.children.length === 0) {
      if (node.depth > maxDepth) {
        maxDepth = node.depth;
        longestNodePaths = [[...currentPath]];
      } else if (node.depth === maxDepth && maxDepth > 0) {
        longestNodePaths.push([...currentPath]);
      }
    } else {
      for (const child of node.children) {
        dfs(child, currentPath);
      }
    }

    currentPath.pop();
  }

  dfs(root, []);

  const lmisNodeIds = new Set();
  const lmisEdgeKeys = new Set();
  const paths = [];

  if (maxDepth > 0) {
    for (const nodePath of longestNodePaths) {
      paths.push(nodePath.slice(1).map(n => n.value));
      for (let i = 0; i < nodePath.length; i++) {
        lmisNodeIds.add(nodePath[i].id);
        if (i > 0) {
          lmisEdgeKeys.add(`${nodePath[i - 1].id}->${nodePath[i].id}`);
        }
      }
    }
  }

  return { maxDepth, paths, lmisNodeIds, lmisEdgeKeys };
}

const SVG_NS = "http://www.w3.org/2000/svg";
const NODE_RADIUS = 20;
const HORIZONTAL_GAP = 60;
const VERTICAL_GAP = 90;
const TOP_MARGIN = 90;

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
  return el;
}

function layoutTree(root) {
  const nodes = [];
  const edges = [];

  function computeWidth(node) {
    if (node.children.length === 0) {
      node.width = 1;
    } else {
      node.width = node.children.reduce((sum, child) => sum + computeWidth(child), 0);
    }
    return node.width;
  }

  const totalWidth = computeWidth(root) * HORIZONTAL_GAP;
  const startX = Math.max(40, (window.innerWidth - totalWidth) / 2);

  function assignPositions(node, leftX) {
    const subtreePx = node.width * HORIZONTAL_GAP;
    const x = leftX + subtreePx / 2;
    const y = TOP_MARGIN + node.depth * VERTICAL_GAP;

    nodes.push({
      id: node.id,
      parentId: node.parentId,
      index: node.index,
      x,
      y,
      label: node.label
    });

    let childLeftX = leftX;
    for (const child of node.children) {
      edges.push({ key: `${node.id}->${child.id}`, from: node.id, to: child.id });
      assignPositions(child, childLeftX);
      childLeftX += child.width * HORIZONTAL_GAP;
    }
  }

  assignPositions(root, startX);
  return { nodes, edges };
}

function renderGraph(viewport, nodes, edges, lmisNodeIds, lmisEdgeKeys, markedParentIds) {
  viewport.innerHTML = "";

  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  // Draw edges first so they appear behind nodes
  for (const edge of edges) {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;

    const isLmisEdge = lmisEdgeKeys.has(edge.key);
    const line = createSvgElement("line", {
      x1: from.x,
      y1: from.y,
      x2: to.x,
      y2: to.y,
      stroke: isLmisEdge ? "#16a34a" : "#000000",
      "stroke-width": isLmisEdge ? 3 : 2
    });
    viewport.appendChild(line);
  }

  // Draw nodes
  for (const node of nodes) {
    const isMarkedParent = markedParentIds.has(node.id);
    const isLmisNode = lmisNodeIds.has(node.id);

    let fill = "#ffffff";
    let stroke = "#000000";
    let strokeWidth = 2;

    if (isLmisNode) {
      fill = "#dcfce7";
      stroke = "#16a34a";
      strokeWidth = 3;
    }
    if (isMarkedParent) {
      fill = "#fef3c7";
      if (!isLmisNode) {
        stroke = "#d97706";
        strokeWidth = 3;
      }
    }

    const circle = createSvgElement("circle", {
      cx: node.x,
      cy: node.y,
      r: NODE_RADIUS,
      fill,
      stroke,
      "stroke-width": strokeWidth
    });
    viewport.appendChild(circle);

    if (node.label !== undefined && node.label !== "") {
      const text = createSvgElement("text", {
        x: node.x,
        y: node.y,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        "font-family": "sans-serif",
        "font-size": "14px",
        fill: "#000000"
      });
      text.textContent = node.label;
      viewport.appendChild(text);
    }

    if (node.index !== null && node.index !== undefined) {
      const indexText = createSvgElement("text", {
        x: node.x - NODE_RADIUS - 2,
        y: node.y - NODE_RADIUS + 2,
        "text-anchor": "end",
        "dominant-baseline": "central",
        "font-family": "sans-serif",
        "font-size": "11px",
        fill: "#555555"
      });
      indexText.textContent = node.index;
      viewport.appendChild(indexText);
    }
  }
}

const svg = document.getElementById("graph");
const controlsForm = document.getElementById("controls");
const sequenceInput = document.getElementById("sequence-input");
const delimiterSelect = document.getElementById("delimiter-select");
const clearBtn = document.getElementById("clear-btn");
const sequenceBar = document.getElementById("sequence-bar");

const viewport = createSvgElement("g");
svg.appendChild(viewport);

const sequence = [];
let markedParentIds = new Set();

let panX = 0;
let panY = 0;
let zoom = 1;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3;

let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragOriginPanX = 0;
let dragOriginPanY = 0;

function applyViewportTransform() {
  viewport.setAttribute("transform", `translate(${panX}, ${panY}) scale(${zoom})`);
}

function update(prevLength = sequence.length) {
  const tree = buildLmisTree(sequence);
  const { maxDepth, paths, lmisNodeIds, lmisEdgeKeys } = findLmisPaths(tree);
  const { nodes, edges } = layoutTree(tree);

  if (sequence.length > prevLength) {
    markedParentIds = new Set(
      nodes
        .filter(n => n.index !== null && n.index >= prevLength && n.parentId !== null)
        .map(n => n.parentId)
    );
  } else if (sequence.length === 0) {
    markedParentIds = new Set();
  }

  if (maxDepth > 0) {
    const lmisText = paths.map(p => `[${p.join(", ")}]`).join(" | ");
    sequenceBar.textContent = `A = [${sequence.join(", ")}]\nLMIS (len ${maxDepth}): ${lmisText}`;
  } else {
    sequenceBar.textContent = "[]";
  }

  renderGraph(viewport, nodes, edges, lmisNodeIds, lmisEdgeKeys, markedParentIds);
  applyViewportTransform();
}

controlsForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const nums = parseSequence(sequenceInput.value, delimiterSelect.value);
  if (nums.length > 0) {
    const prevLength = sequence.length;
    sequence.push(...nums);
    sequenceInput.value = "";
    update(prevLength);
  }
  sequenceInput.focus();
});

clearBtn.addEventListener("click", () => {
  sequence.length = 0;
  markedParentIds = new Set();
  panX = 0;
  panY = 0;
  zoom = 1;
  sequenceInput.focus();
  update();
});

svg.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  isDragging = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  dragOriginPanX = panX;
  dragOriginPanY = panY;
  svg.classList.add("dragging");
  svg.setPointerCapture(e.pointerId);
});

svg.addEventListener("pointermove", (e) => {
  if (!isDragging) return;
  panX = dragOriginPanX + (e.clientX - dragStartX);
  panY = dragOriginPanY + (e.clientY - dragStartY);
  applyViewportTransform();
});

function stopDragging(e) {
  if (!isDragging) return;
  isDragging = false;
  svg.classList.remove("dragging");
  if (svg.hasPointerCapture(e.pointerId)) {
    svg.releasePointerCapture(e.pointerId);
  }
}

svg.addEventListener("pointerup", stopDragging);
svg.addEventListener("pointercancel", stopDragging);

svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
  const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
  const ratio = nextZoom / zoom;

  const rect = svg.getBoundingClientRect();
  const cursorX = e.clientX - rect.left;
  const cursorY = e.clientY - rect.top;

  panX = cursorX - (cursorX - panX) * ratio;
  panY = cursorY - (cursorY - panY) * ratio;
  zoom = nextZoom;

  applyViewportTransform();
}, { passive: false });

window.addEventListener("resize", () => update());

update();
