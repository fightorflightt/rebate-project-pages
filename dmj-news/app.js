const groupList = document.querySelector('.groups');
const resultsKeywords = document.querySelector('#results-keywords');
const clearResults = document.querySelector('#clear-results');
const groupKeywords = document.querySelector('#group-keywords');
const groupPage = document.querySelector('#group-page');
const groupTools = document.querySelector('.group-tools');
const groupToolbar = document.querySelector('.group-toolbar');
const feed = document.querySelector('.material-feed');
const feedEmpty = document.querySelector('#feed-empty');
const selectionFooter = document.querySelector('.selection-footer');
const selectionSummary = document.querySelector('.selection-summary');
const noteButton = document.querySelector('#open-note');
const latestButton = document.querySelector('#jump-to-latest');
const productSheet = document.querySelector('#product-sheet');
const shareSheet = document.querySelector('#share-sheet');
const linkSheet = document.querySelector('#link-sheet');
const editor = document.querySelector('#note-editor');
const titleLabel = document.querySelector('#note-title');
const titleInput = document.querySelector('#note-title-input');
const editTitleButton = document.querySelector('#edit-note-title');
const cancelTitleButton = document.querySelector('#cancel-title-edit');
const saveTitleButton = document.querySelector('#save-note-title');
const titleError = document.querySelector('#title-error');
const noteLink = document.querySelector('#note-link');
const noteCopyHelp = document.querySelector('#note-copy-help');
const toast = document.querySelector('.toast');
const selected = new Set();
const defaultTitle = '好价笔记';
let activeGroup;
let currentView = 'home';
let consumerMode = false;
let focusedMaterial;
let noteTitle = defaultTitle;
let toastTimer;

history.scrollRestoration = 'manual';

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 2400);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeIcon(className) {
  const icon = element('span', `icon ${className}`);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function makeMessageTime(className, sentAt) {
  const time = element('time', className, sentAt);
  time.dateTime = sentAt.replace(' ', 'T') + '+08:00';
  return time;
}

function highlight(node, text, query) {
  if (!query) {
    node.textContent = text;
    return;
  }
  const normalized = text.toLowerCase();
  let start = 0;
  for (let match = normalized.indexOf(query); match !== -1; match = normalized.indexOf(query, start)) {
    const end = match + query.length;
    node.append(text.slice(start, match), element('mark', '', text.slice(match, end)));
    start = end;
  }
  node.append(text.slice(start));
}

function matchesMaterial(material, query) {
  return `${material.product} ${material.text}`.toLowerCase().includes(query);
}

function pageUrl() {
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  return url;
}

function routeHash(view, params) {
  const query = new URLSearchParams(params).toString();
  return `#${view}?${query}`;
}

function navigate(view, params) {
  if (consumerMode) params = { ...params, c: '1' };
  const currentState = { ...history.state, scrollY: window.scrollY };
  history.replaceState(currentState, '');
  history.pushState({ materialBack: true }, '', routeHash(view, params));
  renderRoute();
}

function goBack() {
  if (history.state?.materialBack || (currentView === 'home' && history.length > 1)) {
    history.back();
  } else if (currentView !== 'home' && currentView !== 'consumer') {
    const homeUrl = pageUrl();
    if (consumerMode) homeUrl.hash = 'consumer';
    history.replaceState(null, '', homeUrl);
    renderRoute();
  } else {
    notify('当前已在素材库首页');
  }
}

function openGroup(group, materialId) {
  const params = { g: group.id };
  if (materialId) params.m = materialId;
  navigate('group', params);
}

function buildGroupRow(group, consumer = false) {
  const row = document.createElement('li');
  const button = element('button', 'group-row');
  button.type = 'button';
  const badge = element('span', 'group-icon');
  badge.setAttribute('aria-hidden', 'true');
  badge.append(makeIcon('icon-group'));
  const name = element('span', 'group-name', group.name);
  const action = element('span', 'group-action', consumer ? '查看更多' : '查看素材');
  button.append(badge, name, action);
  if (!consumer) button.append(makeIcon('icon-forward'));
  button.addEventListener('click', () => openGroup(group));
  row.append(button);
  return row;
}

function showManualCopy(text, title) {
  const input = linkSheet.querySelector('textarea');
  linkSheet.querySelector('h2').textContent = title;
  input.value = text;
  linkSheet.showModal();
  input.select();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

async function copyLibrary() {
  if (!['http:', 'https:'].includes(location.protocol)) {
    notify('通过网页打开后可复制链接');
    return;
  }
  const url = pageUrl();
  url.hash = 'consumer';
  if (await copyText(url.href)) {
    notify('素材库链接已复制');
  } else {
    showManualCopy(url.href, '复制链接');
  }
}

function buildResult({ group, material }, query) {
  const row = document.createElement('li');
  const button = element('button', 'result-card');
  button.type = 'button';
  const body = element('span', 'result-body');
  highlight(body, material.text, query);
  const meta = element('span', 'result-meta');
  const badge = element('span', 'group-icon');
  badge.setAttribute('aria-hidden', 'true');
  badge.append(makeIcon('icon-group'));
  const groupName = element('span', 'result-source', group.name);
  const time = makeMessageTime('result-time', material.time);
  meta.append(badge, groupName, time);
  button.append(body, meta);
  button.addEventListener('click', () => openGroup(group, material.id));
  row.append(button);
  return row;
}

function renderResults(rawQuery) {
  const query = rawQuery.trim().toLowerCase();
  const matches = query ? groups.flatMap((group) => group.materials
    .filter((item) => item.type !== 'image' && item.text.toLowerCase().includes(query))
    .map((material) => ({ material, group }))) : [];
  matches.sort((first, second) => second.material.time.localeCompare(first.material.time));
  document.querySelector('.result-list').replaceChildren(...matches.map((item) => buildResult(item, query)));
  document.querySelector('#results-empty').hidden = !query || matches.length > 0;
  document.querySelector('#result-count').textContent = query ? `找到 ${matches.length} 条素材` : '';
  clearResults.hidden = resultsKeywords.value === '';
}

function buildMaterialEntry(material, readOnly) {
  const entry = element('li', 'material-entry');
  const row = element('div', 'material-row');
  row.dataset.material = material.id;
  if (material.id === focusedMaterial) {
    row.setAttribute('aria-current', 'true');
    row.tabIndex = -1;
  }

  const checkbox = element('label', 'select-material');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = selected.has(material.id);
  const materialLabel = { image: '图片', code: '口令' }[material.type] || '文案';
  input.setAttribute('aria-label', `选择${materialLabel}：${material.text}`);
  input.addEventListener('change', () => {
    if (input.checked) selected.add(material.id);
    else selected.delete(material.id);
    updateSelection();
  });
  const indicator = element('span', 'selection-indicator');
  indicator.append(makeIcon('icon-check'));
  checkbox.append(input, indicator);
  checkbox.hidden = readOnly;

  const avatar = element('img', 'material-avatar');
  avatar.src = 'assets/app-icon.png';
  avatar.width = 34;
  avatar.height = 34;
  avatar.alt = '';
  const isImage = material.type === 'image';
  const content = element('div', isImage ? 'material-image' : 'material-bubble');
  let action;
  if (isImage) {
    if (material.size === 'receipt') content.classList.add('receipt-image');
    const image = document.createElement('img');
    image.src = material.image;
    image.alt = material.text;
    image.width = 600;
    image.height = 750;
    content.append(image);
    action = element('a', 'material-action image-download');
    action.href = material.image;
    action.download = `${material.text}.webp`;
    action.setAttribute('aria-label', `下载图片：${material.text}`);
    action.append(makeIcon('icon-download'));
  } else {
    content.textContent = material.text;
    if (material.type === 'code') content.classList.add('material-code');
    action = element('button', 'material-action', '复制');
    action.type = 'button';
    action.setAttribute('aria-label', `复制${materialLabel}：${material.text}`);
    action.addEventListener('click', async () => {
      if (await copyText(material.text)) notify('已复制');
      else showManualCopy(material.text, '复制素材');
    });
  }
  row.append(checkbox, avatar, content, action);
  entry.append(makeMessageTime('material-time', material.time), row);
  return entry;
}

function groupTimeline() {
  return [...(activeGroup?.materials ?? [])].sort((first, second) => first.time.localeCompare(second.time));
}

function renderFeed(noteIds) {
  const query = groupKeywords.value.trim().toLowerCase();
  const readOnly = currentView === 'note';
  const items = groupTimeline().filter((material) =>
    readOnly ? noteIds.has(material.id) : matchesMaterial(material, query)
  );
  feed.replaceChildren(...items.map((item) => buildMaterialEntry(item, readOnly)));
  feedEmpty.hidden = items.length > 0;
  feedEmpty.querySelector('p').textContent = readOnly ? '这条笔记暂不可用' : '没找到相关素材';
  feedEmpty.querySelector('span').textContent = readOnly ? '请核对笔记链接是否完整' : '试试其他商品关键词';
  updateLatestButton();
}

function updateSelection() {
  const count = selected.size;
  selectionFooter.hidden = currentView !== 'group';
  selectionSummary.hidden = count === 0;
  noteButton.disabled = count === 0;
  groupPage.classList.toggle('with-selection', count > 0);
  document.querySelector('#selection-count').textContent = `已选 ${count} 条`;
  document.querySelector('#selected-status').textContent = count ? `已选 ${count} 条素材` : '已清空选择';
  updateLatestButton();
}

function updateLatestButton() {
  const lastEntry = feed.lastElementChild;
  latestButton.hidden = currentView !== 'group' || selected.size > 0 || !lastEntry
    || lastEntry.getBoundingClientRect().bottom <= selectionFooter.getBoundingClientRect().top + 1;
}

function jumpToLatest() {
  const lastEntry = feed.lastElementChild;
  if (!lastEntry) return;
  const message = lastEntry.querySelector('.material-row');
  message.tabIndex = -1;
  message.focus({ preventScroll: true });
  const distance = lastEntry.getBoundingClientRect().bottom - selectionFooter.getBoundingClientRect().top;
  window.scrollBy(0, distance + 10);
  updateLatestButton();
}

function openProductSheet() {
  const products = new Map();
  for (const material of activeGroup.materials) {
    if (!products.has(material.product)) products.set(material.product, []);
    products.get(material.product).push(material);
  }
  const items = Array.from(products, ([product, materials]) => {
    const row = element('li', 'product-row');
    const photo = materials.find((item) => item.type === 'image' && item.size !== 'receipt');
    if (photo) {
      const image = document.createElement('img');
      image.src = photo.image;
      image.alt = '';
      row.append(image);
    } else {
      const badge = element('span', 'product-icon');
      badge.append(makeIcon('icon-bag'));
      row.append(badge);
    }
    const copy = element('div', 'product-copy');
    copy.append(element('strong', '', product), element('span', '', `${materials.length} 条相关素材`));
    row.append(copy);
    return row;
  });
  productSheet.querySelector('.product-list').replaceChildren(...items);
  productSheet.showModal();
}

function updateNotePreview() {
  const items = groupTimeline().filter((item) => selected.has(item.id)).map((item) => item.id);
  const url = pageUrl();
  const params = { g: activeGroup.id, items: items.join(','), title: noteTitle };
  if (consumerMode) params.c = '1';
  url.hash = routeHash('note', params);
  titleLabel.textContent = noteTitle;
  noteLink.value = url.href;
  noteCopyHelp.hidden = true;
}

function setEditing(editing) {
  titleLabel.hidden = editing;
  editTitleButton.hidden = editing;
  titleInput.hidden = !editing;
  cancelTitleButton.hidden = !editing;
  saveTitleButton.hidden = !editing;
  titleError.textContent = '';
  titleInput.removeAttribute('aria-invalid');
  if (editing) {
    titleInput.value = noteTitle;
    titleInput.focus({ preventScroll: true });
  } else if (shareSheet.open) {
    editTitleButton.focus({ preventScroll: true });
  }
  positionShareSheet();
}

function saveNoteTitle() {
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.value = '';
    titleError.textContent = '请输入笔记标题';
    titleInput.setAttribute('aria-invalid', 'true');
    titleInput.focus({ preventScroll: true });
    return false;
  }
  noteTitle = title;
  setEditing(false);
  updateNotePreview();
  return true;
}

async function copyNote(includeTitle) {
  if (!titleInput.hidden && !saveNoteTitle()) return;
  const content = includeTitle ? `${noteTitle}\n${noteLink.value}` : noteLink.value;
  if (await copyText(content)) {
    shareSheet.close();
    notify(includeTitle ? '笔记文案已复制' : '笔记链接已复制');
  } else if (includeTitle) {
    shareSheet.close();
    showManualCopy(content, '复制文案');
  } else {
    noteCopyHelp.hidden = false;
    noteLink.select();
  }
}

function openShareSheet() {
  if (!selected.size) {
    notify('请先勾选要分享的素材');
    return;
  }
  noteTitle = defaultTitle;
  setEditing(false);
  updateNotePreview();
  shareSheet.showModal();
}

function positionShareSheet() {
  const viewport = window.visualViewport;
  const inset = viewport && shareSheet.open && !titleInput.hidden
    ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
  shareSheet.style.setProperty('--keyboard-inset', `${inset}px`);
}

function renderRoute({ restoreScroll = false } = {}) {
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  const [view, query] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(query);
  consumerMode = view === 'consumer' || params.get('c') === '1';
  document.title = consumerMode ? '优质素材库实时播报' : '云发单素材库 · 呆萌价';
  activeGroup = groups.find((group) => group.id === params.get('g'));
  currentView = 'home';
  if (view === 'consumer' || view === 'search' || view === 'note' || (view === 'group' && activeGroup)) currentView = view;

  document.querySelector('#home-page').hidden = currentView !== 'home';
  document.querySelector('#consumer-page').hidden = currentView !== 'consumer';
  document.querySelector('#results-page').hidden = currentView !== 'search';
  groupPage.hidden = !['group', 'note'].includes(currentView);
  focusedMaterial = currentView === 'group' ? params.get('m') : null;
  selected.clear();
  updateSelection();

  if (currentView === 'search') {
    resultsKeywords.value = params.get('q') || '';
    renderResults(resultsKeywords.value);
  }
  if (!groupPage.hidden) {
    const readOnly = currentView === 'note';
    const title = readOnly ? (params.get('title') || defaultTitle).trim().slice(0, 30) : activeGroup.name;
    document.querySelector('#group-name').textContent = title || defaultTitle;
    groupTools.hidden = readOnly;
    groupToolbar.hidden = readOnly;
    groupPage.classList.toggle('note-page', readOnly);
    groupKeywords.value = '';
    const ids = readOnly ? new Set((params.get('items') || '').split(',')) : undefined;
    renderFeed(ids);
  }

  const savedScroll = restoreScroll ? history.state?.scrollY : undefined;
  window.scrollTo(0, savedScroll ?? 0);
  const target = feed.querySelector('[aria-current="true"]');
  if (focusedMaterial && target && savedScroll === undefined) {
    const headerBottom = groupPage.querySelector('.group-header').getBoundingClientRect().bottom;
    const bounds = target.closest('.material-entry').getBoundingClientRect();
    const targetTop = headerBottom + 12;
    const targetBottom = Math.max(window.innerHeight - 124, targetTop + bounds.height);
    if (bounds.top < targetTop) window.scrollBy(0, bounds.top - targetTop);
    else if (bounds.bottom > targetBottom) window.scrollBy(0, bounds.bottom - targetBottom);
    target.focus({ preventScroll: true });
  }
  updateLatestButton();
}

for (const openSearch of document.querySelectorAll('#open-search, #open-consumer-search')) {
  openSearch.addEventListener('click', () => {
    navigate('search', { q: '' });
    resultsKeywords.focus({ preventScroll: true });
  });
}
for (const back of document.querySelectorAll('#back, [data-back]')) {
  back.addEventListener('click', goBack);
}
document.querySelector('#home-page .copy-button').addEventListener('click', copyLibrary);

function updateResults() {
  const query = resultsKeywords.value.trim();
  const params = { q: query };
  if (consumerMode) params.c = '1';
  history.replaceState(history.state, '', routeHash('search', params));
  renderResults(query);
  window.scrollTo(0, 0);
}

document.querySelector('.results-search').addEventListener('submit', (event) => {
  event.preventDefault();
  updateResults();
  if (resultsKeywords.value.trim()) resultsKeywords.blur();
  else resultsKeywords.focus();
});
resultsKeywords.addEventListener('input', (event) => {
  if (!event.isComposing) updateResults();
});
resultsKeywords.addEventListener('compositionend', updateResults);
clearResults.addEventListener('click', () => {
  resultsKeywords.value = '';
  updateResults();
  resultsKeywords.focus();
});

document.querySelector('.group-search').addEventListener('submit', (event) => {
  event.preventDefault();
  groupKeywords.blur();
});
groupKeywords.addEventListener('input', () => {
  focusedMaterial = null;
  renderFeed();
  window.scrollTo(0, 0);
});
document.querySelector('#clear-selection').addEventListener('click', () => {
  selected.clear();
  for (const checkbox of feed.querySelectorAll('input:checked')) checkbox.checked = false;
  updateSelection();
});
document.querySelector('#refresh-group').addEventListener('click', () => {
  renderFeed();
  notify('素材已刷新');
});
document.querySelector('#open-products').addEventListener('click', openProductSheet);
document.querySelector('#open-share').addEventListener('click', openShareSheet);
noteButton.addEventListener('click', openShareSheet);
latestButton.addEventListener('click', jumpToLatest);
window.addEventListener('scroll', updateLatestButton, { passive: true });
window.addEventListener('resize', updateLatestButton);
editTitleButton.addEventListener('click', () => setEditing(true));
cancelTitleButton.addEventListener('click', () => setEditing(false));
editor.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!titleInput.hidden) saveNoteTitle();
});
titleInput.addEventListener('input', () => {
  titleError.textContent = '';
  titleInput.removeAttribute('aria-invalid');
});
document.querySelector('#copy-note-text').addEventListener('click', () => copyNote(true));
document.querySelector('#copy-note').addEventListener('click', () => copyNote(false));
window.visualViewport?.addEventListener('resize', positionShareSheet);
window.visualViewport?.addEventListener('scroll', positionShareSheet);
shareSheet.addEventListener('cancel', (event) => {
  if (!titleInput.hidden) {
    event.preventDefault();
    setEditing(false);
  }
});

for (const sheet of [shareSheet, productSheet, linkSheet]) {
  sheet.addEventListener('click', (event) => {
    if (event.target !== sheet) return;
    const box = sheet.getBoundingClientRect();
    if (event.clientY < box.top || event.clientX < box.left || event.clientX > box.right) {
      sheet.close();
    }
  });
}

window.addEventListener('popstate', () => renderRoute({ restoreScroll: true }));
groupList.replaceChildren(...groups.map((group) => buildGroupRow(group)));
document.querySelector('.consumer-groups').replaceChildren(...groups.map((group) => buildGroupRow(group, true)));
renderRoute();
