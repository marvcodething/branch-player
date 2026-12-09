const STEPS = [
  { title: 'Story map', target: '[data-tutorial="map"]', text: 'This canvas is your story. Each card is a video node, and arrows show where playback can go next. Use + Node to add a node.' },
  { title: 'Cards and connections', target: '[data-tutorial="legend"]', fallback: '[data-tutorial="map"]', text: 'The legend explains the edges: green is the default choice, white is another choice, and purple continues automatically when a node has one choice. Dashed edges loop back.' },
  { title: 'Move around the map', target: '[data-tutorial="fit"]', fallback: '[data-tutorial="map"]', text: 'Drag empty canvas space to pan and drag a card to reposition it. Use + and − to zoom, 1 to reset to 100%, and Fit (or 0) to show every node.' },
  { title: 'Select and edit a node', target: '[data-tutorial="node-name"]', fallback: '[data-tutorial="map"]', needsNode: true, text: 'Select a card to open its side panel. Rename it here and choose its video below. The node ID stays stable for story links.' },
  { title: 'Video and clip library', target: '[data-tutorial="upload"]', fallback: '[data-tutorial="map"]', needsNode: true, text: 'Choose a video for the selected node or upload a clip. Use Clips in the footer to manage this story’s uploaded videos.' },
  { title: 'Prompts', target: '[data-tutorial="prompt"]', fallback: '[data-tutorial="map"]', needsNode: true, text: 'A prompt appears above the viewer’s choices near the end of this node. Choice labels are edited in the list below it.' },
  { title: 'Connect branches', target: '[data-tutorial="edge-handle"]', fallback: '[data-tutorial="map"]', demo: true, text: 'Drag the yellow handle on a node onto another node to add a choice. Drag it onto empty canvas to create and connect a new node. This preview is only an illustration; it does not edit your map.' },
  { title: 'Choice order and fallback', target: '[data-tutorial="choices"]', fallback: '[data-tutorial="map"]', needsNode: true, text: 'Each choice points to a next node. Reorder or remove choices here. The first choice is the default if the viewer does not choose; a node with one choice continues automatically.' },
  { title: 'Overrides and node actions', target: '[data-tutorial="overrides"]', fallback: '[data-tutorial="map"]', needsNode: true, text: 'Overrides change the choice window or fallback for just this node. Set as start changes the story’s first node. Delete node removes the node and its connections.' },
  { title: 'Title, validation, and saving', target: '[data-tutorial="story-title"]', text: 'Name your story here. The status shows save state and validation problems. Edits save automatically; Save also lets you request a save now.' },
  { title: 'Preview your story', target: '#draftBtn', text: 'Draft play builds a faster, lower-quality preview. Play builds the full-quality player version. Unchanged clips are reused between builds.' },
  { title: 'Export', target: '#exportBtn', text: 'Export builds a static site package you can host or embed. Use Draft play or Play when you just want to preview the story.' }
];

export function createEditorTutorial({ getSelected = () => null, selectNode = () => {} } = {}) {
  const $ = selector => document.querySelector(selector);
  const launch = $('#tutorialBtn');
  const layer = $('#editorTutorial');
  const card = $('#tourCard');
  if (!launch || !layer || !card) return;

  const curtains = ['#tourCurtainTop', '#tourCurtainBottom', '#tourCurtainLeft', '#tourCurtainRight'].map($);
  const spotlight = $('#tourSpotlight');
  const heading = $('#tourHeading');
  const description = $('#tourDescription');
  const progress = $('#tourProgress');
  const back = $('#tourBack');
  const next = $('#tourNext');
  const demo = $('#tourEdgeDemo');
  const selectNodeButton = $('#tourSelectNode');
  const completionKey = 'branch-player.editor-tutorial.v1.completed';
  let index = 0;
  let returnFocus = null;
  let previousSelection = null;
  let pausedForNode = false;

  function visible(el) {
    if (!el || !el.getClientRects().length) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function findTarget(step) {
    const primary = $(step.target);
    if (visible(primary)) return primary;
    const fallback = step.fallback && $(step.fallback);
    return visible(fallback) ? fallback : launch;
  }

  function position() {
    if (layer.hidden) return;
    const step = STEPS[index];
    const target = findTarget(step);
    const r = target.getBoundingClientRect();
    const pad = 7;
    const x = Math.max(0, r.left - pad);
    const y = Math.max(0, r.top - pad);
    const right = Math.min(innerWidth, r.right + pad);
    const bottom = Math.min(innerHeight, r.bottom + pad);
    const rect = { left: x, top: y, right, bottom };

    curtains[0].style.cssText = `left:0;top:0;width:100%;height:${rect.top}px`;
    curtains[1].style.cssText = `left:0;top:${rect.bottom}px;width:100%;height:${Math.max(0, innerHeight - rect.bottom)}px`;
    curtains[2].style.cssText = `left:0;top:${rect.top}px;width:${rect.left}px;height:${rect.bottom - rect.top}px`;
    curtains[3].style.cssText = `left:${rect.right}px;top:${rect.top}px;width:${Math.max(0, innerWidth - rect.right)}px;height:${rect.bottom - rect.top}px`;
    spotlight.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.right - rect.left}px;height:${rect.bottom - rect.top}px`;

    const pop = card.getBoundingClientRect();
    const width = pop.width;
    const left = Math.min(Math.max(12, (rect.left + rect.right - width) / 2), innerWidth - width - 12);
    const below = rect.bottom + 12;
    const above = rect.top - pop.height - 12;
    const top = below + pop.height <= innerHeight - 12 ? below : above >= 12 ? above : Math.max(12, innerHeight - pop.height - 12);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  function render() {
    const step = STEPS[index];
    heading.textContent = step.title;
    description.textContent = step.text;
    progress.textContent = `Step ${index + 1} of ${STEPS.length}`;
    back.disabled = index === 0;
    next.textContent = index === STEPS.length - 1 ? 'Finish' : 'Next';
    demo.hidden = !step.demo;
    selectNodeButton.hidden = !(step.needsNode && !visible($('#panel')) && $('[data-tutorial="node-card"]'));
    const target = $(step.target);
    if (step.needsNode && visible($('#panel')) && visible(target)) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    requestAnimationFrame(position);
    heading.focus();
  }

  function removeOverlayListeners() {
    window.removeEventListener('resize', position);
    window.removeEventListener('scroll', position, true);
  }

  function pauseForNode() {
    pausedForNode = true;
    layer.hidden = true;
    document.body.classList.remove('ed-tour-active');
    document.body.classList.add('ed-tour-paused');
    removeOverlayListeners();
    $('[data-tutorial="map"]')?.focus({ preventScroll: true });
  }

  function resumeAfterNode() {
    if (!pausedForNode) return;
    pausedForNode = false;
    layer.hidden = false;
    document.body.classList.remove('ed-tour-paused');
    document.body.classList.add('ed-tour-active');
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    render();
  }

  function close(completed = false) {
    if (layer.hidden && !pausedForNode) return;
    layer.hidden = true;
    pausedForNode = false;
    document.body.classList.remove('ed-tour-active');
    document.body.classList.remove('ed-tour-paused');
    removeOverlayListeners();
    if (getSelected() !== previousSelection) selectNode(previousSelection);
    if (completed) {
      try { localStorage.setItem(completionKey, '1'); } catch {}
    }
    returnFocus?.focus();
  }

  function open() {
    index = 0;
    pausedForNode = false;
    document.body.classList.remove('ed-tour-paused');
    returnFocus = document.activeElement;
    previousSelection = getSelected();
    layer.hidden = false;
    document.body.classList.add('ed-tour-active');
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    render();
  }

  launch.addEventListener('click', open);
  $('#tourClose').addEventListener('click', () => close());
  $('#tourSkip').addEventListener('click', () => close());
  selectNodeButton.addEventListener('click', pauseForNode);
  back.addEventListener('click', () => { if (index > 0) { index--; render(); } });
  next.addEventListener('click', () => {
    if (index === STEPS.length - 1) return close(true);
    index++;
    render();
  });

  card.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const focusable = [...card.querySelectorAll('button:not(:disabled)')];
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('editor-node-selected', resumeAfterNode);
  document.addEventListener('keydown', event => {
    if (pausedForNode && event.key === 'Escape') { event.preventDefault(); close(); }
  });
}
