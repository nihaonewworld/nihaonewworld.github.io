(() => {
  'use strict';
  const repo = 'nihaonewworld/biology-knowledge-base';
  const root = '06_Analyses';
  const api = 'https://api.github.com/repos/' + repo;
  const search = document.getElementById('search');
  const status = document.getElementById('status');
  const folders = document.getElementById('folders');
  const retry = document.getElementById('retry');
  let notebooks = [];
  let commit;

  async function read(path, cache = 'default') {
    const response = await fetch(api + path, { cache });
    if (!response.ok) throw new Error('GitHub returned ' + response.status);
    return response.json();
  }

  // GitHub may truncate recursive trees. Walk individual directories in that case.
  async function notebookPaths(sha, prefix = '') {
    const path = '/git/trees/' + sha;
    const result = await read(path + '?recursive=1');
    const entries = result.truncated ? (await read(path)).tree : result.tree;
    const paths = [];
    for (const entry of entries) {
      const name = prefix + entry.path;
      if (name.split('/').includes('.ipynb_checkpoints')) continue;
      if (result.truncated && entry.type === 'tree') {
        paths.push(...await notebookPaths(entry.sha, name + '/'));
      } else if (entry.type === 'blob' && name.toLowerCase().endsWith('.ipynb')) {
        paths.push(name);
      }
    }
    return paths;
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    const groups = new Map();
    let count = 0;
    for (const path of notebooks) {
      const slash = path.lastIndexOf('/');
      const filename = path.slice(slash + 1);
      if (!filename.toLowerCase().includes(query)) continue;
      const folder = slash < 0 ? root : path.slice(0, slash);
      if (!groups.has(folder)) groups.set(folder, []);
      groups.get(folder).push({ path, filename });
      count++;
    }

    folders.replaceChildren();
    for (const [folder, files] of groups) {
      const details = document.createElement('details');
      details.open = Boolean(query);
      const summary = document.createElement('summary');
      summary.textContent = folder;
      const number = document.createElement('span');
      number.textContent = String(files.length);
      summary.append(number);
      const list = document.createElement('ul');
      for (const { path, filename } of files) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.textContent = filename;
        const encoded = path.split('/').map(encodeURIComponent).join('/');
        link.href = 'https://nbviewer.org/github/' + repo + '/blob/' + commit + '/' + root + '/' + encoded;
        item.append(link);
        list.append(item);
      }
      details.append(summary, list);
      folders.append(details);
    }
    status.textContent = count
      ? count + (count === 1 ? ' notebook' : ' notebooks')
      : query ? 'No matching filenames. Try another search.' : 'No notebooks in ' + root + '.';
  }

  async function load() {
    status.textContent = 'Loading notebooks from GitHub…';
    retry.hidden = true;
    try {
      const branch = await read('/branches/main', 'no-cache');
      commit = branch.commit.sha;
      const tree = await read('/git/trees/' + branch.commit.commit.tree.sha);
      const directory = tree.tree.find(entry => entry.type === 'tree' && entry.path === root);
      notebooks = directory ? (await notebookPaths(directory.sha)).sort() : [];
      search.disabled = false;
      render();
    } catch {
      status.textContent = 'Could not load the directory from GitHub. Try again or browse the source below.';
      retry.hidden = false;
    }
  }

  search.addEventListener('input', render);
  retry.addEventListener('click', load);
  load();
})();
