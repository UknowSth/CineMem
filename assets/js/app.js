(() => {
  'use strict';
  const {films, methods, cases, figures, tables, bibtex} = CineMem;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const pad = number => String(number).padStart(2, '0');
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#${name}"/></svg>`;
  const wrap = (i, length) => (i + length) % length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const play = video => video.play().catch(() => {}); // Browsers can decline autoplay or cancel a pending seek.
  const mediaUpdates = [];
  const backgroundAllowed = () => !document.hidden && !$('dialog[open]');
  const updateMedia = () => mediaUpdates.forEach(update => update());
  // Multiple decoders can cut the browser's refresh rate in half. Hold the
  // current frames during a scroll gesture, keeping the user's play/pause state.
  let scrolling = false, idle;
  const scrollUpdates = new Set();
  addEventListener('scroll', () => {
    if (!scrolling) {
      scrolling = true;
      scrollUpdates.forEach(update => update());
    }
    clearTimeout(idle);
    idle = setTimeout(() => {
      scrolling = false;
      scrollUpdates.forEach(update => update());
    }, 120);
  }, {passive: true});
  document.addEventListener('visibilitychange', updateMedia);

  function choices(root, labels, select, initial = 0, panel = null) {
    const tab = !!panel;
    if (tab) {
      root.setAttribute('role', 'tablist');
      panel.setAttribute('role', 'tabpanel');
    }
    const buttons = labels.map((label, i) => {
      const button = document.createElement('button');
      button.textContent = label;
      if (tab) {
        button.id = root.id + '-' + i;
        button.setAttribute('role', 'tab');
        button.setAttribute('aria-controls', panel.id);
        button.onkeydown = event => {
          const target = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: labels.length - 1}[event.key];
          if (target === undefined) return;
          event.preventDefault();
          const next = buttons[wrap(target, labels.length)];
          next.focus();
          next.click();
        };
      }
      button.onclick = () => { mark(i); select(i); };
      return button;
    });
    root.replaceChildren(...buttons);
    function mark(index) {
      buttons.forEach((button, i) => {
        button.setAttribute(tab ? 'aria-selected' : 'aria-pressed', i === index);
        if (tab) button.tabIndex = i === index ? 0 : -1;
      });
      if (tab) panel.setAttribute('aria-labelledby', buttons[index].id);
    }
    mark(initial);
    return mark;
  }

  function navigation() {
    const menu = $('#menu');
    const nav = $('#nav');
    const toggle = open => {
      menu.setAttribute('aria-expanded', open);
      nav.classList.toggle('open', open);
    };
    menu.onclick = () => {
      const opening = !nav.classList.contains('open');
      toggle(opening);
      if (opening) $('a', nav).focus();
    };
    nav.addEventListener('focusout', event => {
      if (!nav.contains(event.relatedTarget) && event.relatedTarget !== menu) toggle(false);
    });
    document.addEventListener('click', event => { if (!menu.contains(event.target)) toggle(false); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && nav.classList.contains('open')) { toggle(false); menu.focus(); }
    });
    const links = $$('a', nav);
    const sections = links.map(link => $(link.hash));
    const progress = $('#progress');
    let active, pending = false;
    function refresh() {
      pending = false;
      const height = document.documentElement.scrollHeight - innerHeight;
      const fraction = Math.min(1, scrollY / Math.max(1, height));
      const current = fraction >= .999 ? links.length - 1 :
        sections.findLastIndex(section => section.getBoundingClientRect().top <= 130);
      progress.style.transform = `scaleX(${fraction})`;
      if (active === current) return;
      links[active]?.removeAttribute('aria-current');
      links[current]?.setAttribute('aria-current', 'location');
      active = current;
    }
    function schedule() {
      if (!pending) requestAnimationFrame(refresh);
      pending = true;
    }
    addEventListener('scroll', schedule, {passive: true});
    new ResizeObserver(schedule).observe(document.body);
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      });
    }, {rootMargin: '100px'});
    $$('.chapter').forEach(section => {
      section.classList.add('reveal');
      reveal.observe(section);
    });
    refresh();
  }

  function dialogs() {
    $$('dialog').forEach(dialog => {
      $('[data-close]', dialog).onclick = () => dialog.close();
      dialog.addEventListener('close', updateMedia);
      dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
      dialog.onkeydown = event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        $('[data-dir="' + (event.key === 'ArrowRight' ? 1 : -1) + '"]', dialog).click();
      };
    });
  }

  function observePlayback(video, auto = true, threshold = .25, preview = false) {
    let visible = false;
    let wanted = auto && !reduced.matches;
    const update = () => {
      if (visible && wanted && backgroundAllowed() && !(preview && scrolling)) play(video);
      else video.pause();
    };
    mediaUpdates.push(update);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      if (preview) {
        if (visible) scrollUpdates.add(update);
        else scrollUpdates.delete(update);
      }
      update();
    }, {threshold});
    observer.observe(video);
    video.addEventListener('play', () => {
      if (visible && backgroundAllowed()) wanted = true;
    });
    video.addEventListener('pause', () => {
      if (visible && backgroundAllowed() && video.paused && !(preview && scrolling)) wanted = false;
    });
    return update;
  }

  function activeShot(film, video) {
    return Math.max(0, film.shots.findLastIndex(shot => shot.start <= video.currentTime + .0001));
  }

  function feature() {
    const video = $('#feature');
    const film = films[4];
    const toggle = $('#feature-play');
    const strip = $('#strip');
    video.src = film.src;
    film.shots.forEach(({start}, i) => {
      const button = document.createElement('button');
      button.innerHTML = `<img src="./assets/stills/farmhouse-${i + 1}.jpg" alt="Preview shot ${i + 1}">`;
      button.onclick = () => { video.currentTime = start; play(video); };
      strip.append(button);
    });
    const buttons = $$('button', strip);
    function frame() {
      const shot = activeShot(film, video);
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === shot));
      video.classList.toggle('reverse', shot % 2 === 1);
      $('#shot-label').textContent = `SHOT ${pad(shot + 1)} / 05`;
      const t = video.currentTime;
      $('#timecode').textContent = `00:${pad(Math.floor(t))}:${pad(Math.floor((t % 1) * 16))}`;
    }
    video.ontimeupdate = frame;
    video.onseeked = frame;
    video.onplay = video.onpause = () => {
      toggle.innerHTML = icon(video.paused ? 'play' : 'pause');
      toggle.setAttribute('aria-label', video.paused ? 'Play preview' : 'Pause preview');
    };
    toggle.onclick = () => video.paused ? play(video) : video.pause();
    frame();
    observePlayback(video, false);
    const teaser = $('#teaser video');
    teaser.autoplay = !reduced.matches;
    observePlayback(teaser, true, .12);
  }

  function memoryLab() {
    const tags = ['subjectA','vest','subjectB','table','window','ambient'];
    const names = ['Subject A','Clothing','Subject B','Table','Window','Ambient'];
    // Each digit denotes a semantic cluster. Two low-affinity ambient tokens
    // (0) never rank in the top 24, even in the union of all query-head pairs.
    const layouts = [
      ['551656','511116','622234','422434'],
      ['553356','533316','123326','123344'],
      ['556605','522110','614426','444416']
    ];
    const titles = ['Cafe Subject A','Reverse Subject B','Tabletop Cutaway'];
    const grid = $('#grids');
    const tokens = [];
    layouts.forEach((rows, i) => {
      const shot = document.createElement('div');
      shot.className = 'memory-shot';
      shot.innerHTML = `<h4>Shot ${i + 1}<span>${titles[i]}</span></h4><div class="tokens"></div>`;
      for (const digit of rows.join('')) {
        const cluster = Number(digit);
        const tag = (cluster || 6) - 1;
        const cell = document.createElement('span');
        cell.dataset.tag = tags[tag];
        cell.title = names[tag] + (cluster ? ' · C' + cluster : ' · low affinity');
        cell.style.setProperty('--cue', `var(--c${tag + 1})`);
        $('.tokens', shot).append(cell);
        tokens.push({cell, cluster, frame: i});
      }
      grid.append(shot);
    });
    const legend = $('#legend');
    const queries = ['Subject A Face', 'Blue Blouse & Vest', 'Table & Cup Continuity', 'Warm Cafe Backdrop'];
    // Primary and secondary preferences for each query × head.
    const routing = [
      [[1,2],[1,3],[1,5]],
      [[2,3],[2,1],[2,6]],
      [[4,1],[4,2],[4,5]],
      [[5,3],[6,4],[5,6]]
    ];
    function route(pair) {
      return tokens.filter(t => t.cluster).sort((a, b) => {
        const rank = t => pair.includes(t.cluster) ? pair.indexOf(t.cluster) : 2;
        return rank(a) - rank(b);
      }).slice(0, 24);
    }
    const routes = routing.map(heads => heads.map(route));
    const union = new Set(routes.flat(2));
    const shared = new Set(tokens.slice(0, 24));
    let cine = true, head = 0, query = 0, timer;
    const tour = $('#tour');
    const markQuery = choices($('#queries'), queries.map((q, i) => `Q${i + 1} · ${q}`), choose);
    const buttons = $$('#queries button');
    buttons.forEach((button, i) => {
      button.onpointerenter = event => { if (event.pointerType === 'mouse') choose(i); };
      button.onfocus = () => choose(i);
    });
    function setTour(on) {
      clearInterval(timer);
      timer = on ? setInterval(() => {
        if (backgroundAllowed()) { query = (query + 1) % 4; render(); }
      }, 1900) : null;
      tour.setAttribute('aria-pressed', on);
      $('use', tour).setAttribute('href', on ? '#pause' : '#play');
    }
    tour.onclick = () => setTour(!timer);
    function choose(i) { setTour(false); query = i; render(); }
    choices($('#strategies'), ['Vanilla: Frame-Level Shared', 'CineMem: Clustered + Query-Head-Wise'], i => { cine = !!i; render(); }, 1);
    choices($('#heads'), ['Head 1 · Subject Identity','Head 2 · Clothing & Props','Head 3 · Set & Lighting','Union (All Heads)'], i => { head = i; render(); });

    const svg = $('#routes');
    function connect() {
      const box = svg.getBoundingClientRect();
      if (!box.width) return;
      const target = buttons[query].getBoundingClientRect();
      const x = target.left - box.left;
      const y = target.top + target.height / 2 - box.top;
      svg.innerHTML = $$('.tokens', grid).map(group => {
        if (!$('.hit, .redundant', group)) return '';
        const rect = group.getBoundingClientRect();
        const a = rect.left + rect.width / 2 - box.left;
        const b = rect.bottom - box.top + 5;
        return `<path d="M${a} ${b} C${a} ${b+65} ${x-38} ${b+56} ${x-32} ${b+25} S${x-32} ${y} ${x-3} ${y}"/><circle cx="${a}" cy="${b}" r="3"/>`;
      }).join('');
    }
    function readout(selector, percent, detail) {
      const el = $(selector);
      el.innerHTML = `${percent}% <small>${detail}</small>`;
      el.nextElementSibling.firstChild.style.width = percent + '%';
    }
    function render() {
      markQuery(query);
      const all = head === 3;
      const wanted = new Set(all ? routes[query].flat() : routes[query][head]);
      const chosen = cine ? (all ? union : wanted) : shared;
      const pairs = all ? routing[query].flat() : routing[query][head];
      const relevant = t => pairs.includes(t.cluster);
      let hits = 0;
      $('#console').classList.toggle('vanilla', !cine);
      tokens.forEach(t => {
        const picked = chosen.has(t);
        const useful = all && cine ? union.has(t) : relevant(t);
        if (picked && useful) hits++;
        t.cell.textContent = cine && t.cluster ? 'C' + t.cluster : '';
        t.cell.className = picked ? (useful ? 'hit' : 'redundant') : useful ? 'missed' : '';
        if (cine && wanted.has(t) && relevant(t)) t.cell.classList.add('focus');
      });
      legend.innerHTML = cine ? names.map((name, i) =>
        `<span style="--cue:var(--c${i+1})">C${i+1} ${name}</span>`).join('') :
        '<span style="--cue:var(--accent-gold)">Relevant</span><span style="--cue:var(--accent-coral)">Redundant</span><span style="--cue:var(--ink-muted)">Missed</span>';
      $('#selection').textContent = cine ?
        `${all ? 'All queries & heads · highlighted' : 'Retrieved'} → ${[...new Set(pairs)].map(id => 'C' + id).join(' + ')}` :
        'Shot 1 shared by every query and head';
      // Precision is per retrieval, even when the grid shows collective coverage.
      if (all) {
        hits = 0;
        routing.forEach((heads, q) => heads.forEach((pair, h) => {
          const retrieved = cine ? routes[q][h] : shared;
          for (const token of retrieved) if (pair.includes(token.cluster)) hits++;
        }));
      }
      const count = all ? routing.length * routing[0].length * 24 : chosen.size;
      readout('#precision', Math.round(100 * hits / count), all ? 'Mean across Q,H' : `${hits} / ${count} tokens`);
      readout('#coverage', cine ? +(100 * union.size / tokens.length).toFixed(1) : 33, cine ? 'Union across Q,H' : 'Shared across all Q,H');
      connect();
    }
    new ResizeObserver(connect).observe($('.lab-grid'));
    render();
  }

  const allImages = figures.flatMap(f => f.images);
  function plate(figure, root) {
    root.innerHTML = `<figure>
      <div class="toolbar"><h3>${figure.title}</h3><button class="btn">${icon('expand')}Zoom Fullscreen</button></div>
      <div class="plate">${figure.images.map(([src, alt]) =>
        `<button aria-label="Zoom ${alt}"><img src="${src}" loading="lazy" alt="${alt}"></button>`).join('')}</div>
      <figcaption>${figure.caption}</figcaption>
    </figure>`;
    $$('button', root).forEach((button, i) => {
      button.onclick = () => openImage(allImages.indexOf(figure.images[Math.max(0, i - 1)]));
    });
  }

  function openImage(index) {
    const dialog = $('#lightbox');
    const optical = $('#optical');
    const img = $('img', optical);
    const [src, alt] = allImages[index];
    $('#image-title').textContent = figures.find(f => f.images.includes(allImages[index])).title;
    $('#image-number').textContent = `${pad(index + 1)} / ${pad(allImages.length)}`;
    img.alt = alt;
    img.src = src;
    const size = zoom => {
      optical.classList.toggle('actual', zoom);
      $('#zoom').textContent = zoom ? 'Fit image' : 'Actual size';
      optical.scrollTo(0, 0);
    };
    size(false);
    img.onclick = $('#zoom').onclick = () => size(!optical.classList.contains('actual'));
    $$('[data-dir]', dialog).forEach(b => {
      b.onclick = () => openImage(wrap(index + Number(b.dataset.dir), allImages.length));
    });
    if (!dialog.open) { dialog.showModal(); updateMedia(); }
  }

  function paperFigures() {
    const display = index => plate(figures[index], $('#figure'));
    choices($('#fig-tabs'), figures.slice(0, 4).map(f => f.title), display, 0, $('#figure'));
    display(0);
  }

  function screeningRoom() {
    const grid = $('#films');
    const dialog = $('#theater');
    const player = $('video', dialog);
    const search = $('#search');
    const categories = ['all','dialogue','portrait','scene','extended'];
    const labels = ['All','Dialogues & Revisit','Portraits & Craft','Scenes & Objects','Extended 30s+'];
    let selected = 0, results, current, rate = 1;
    const preload = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.poster = entry.target.dataset.poster;
        preload.unobserve(entry.target);
      }
    }, {rootMargin: '380px'});
    const cards = films.map((film, i) => {
      const card = document.createElement('article');
      card.className = 'panel film';
      card.innerHTML = `
        <div class="screen">
          <video muted playsinline loop preload="none" aria-label="${film.title}"></video>
          <span class="badge"></span>
          <button class="round enlarge" aria-label="Expand Theater · ${film.title}">${icon('expand')}</button>
          <button class="round toggle" aria-label="Play ${film.title}">${icon('play')}</button>
        </div>
        <div class="timeline">${film.shots.map(({start, seconds}, j) =>
          `<button style="flex-grow:${seconds}" aria-label="Shot ${j+1}, ${start.toFixed(1)} seconds">S${j+1}</button>`).join('')}<i></i></div>
        <div class="film-meta">
          <span>${pad(i+1)}</span><div><h3>${film.title}</h3><small>${film.shots.length} Shots · ${film.duration.toFixed(1)}s</small></div>
        </div>
        <div class="film-actions">
          <button aria-expanded="false" aria-controls="prompt-${i}">${icon('plus')}Prompt</button>
          <button class="open">${icon('film')}Theater</button>
        </div>
        <p hidden id="prompt-${i}">${film.prompt}</p>`;
      grid.append(card);
      const video = $('video', card);
      video.src = film.src;
      video.dataset.poster = film.poster;
      const segments = $$('.timeline button', card);
      const line = $('.timeline i', card);
      const badge = $('.badge', card);
      const toggle = $('.toggle', card);
      const prompt = $('[aria-expanded]', card);
      let last, frame;
      function draw() {
        const shot = activeShot(film, video);
        if (last !== shot) {
          last = shot;
          badge.textContent = `SHOT ${pad(shot + 1)} / ${pad(segments.length)}`;
          segments.forEach((button, j) => button.setAttribute('aria-pressed', j === shot));
        }
        const progress = video.currentTime / (video.duration || film.duration);
        line.style.transform = `translateX(${progress * 100}%)`;
      }
      function tick() {
        draw();
        if (!video.paused) frame = requestAnimationFrame(tick);
      }
      video.onplay = video.onpause = () => {
        cancelAnimationFrame(frame);
        toggle.innerHTML = icon(video.paused ? 'play' : 'pause');
        toggle.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + film.title);
        card.classList.toggle('playing', !video.paused);
        tick();
      };
      video.onseeked = draw;
      draw();
      toggle.onclick = () => video.paused ? play(video) : video.pause();
      segments.forEach((button, j) => {
        button.onclick = () => { video.currentTime = film.shots[j].start; play(video); };
      });
      prompt.onclick = () => {
        const text = $('p', card);
        text.hidden = !text.hidden;
        prompt.setAttribute('aria-expanded', !text.hidden);
      };
      $('.enlarge', card).onclick = $('.open', card).onclick = () => show(i, video.currentTime);
      preload.observe(video);
      observePlayback(video, true, .25, true);
      return card;
    });

    const categoryButtons = $('#categories');
    choices(categoryButtons, labels, index => { selected = index; filter(); });
    function filter() {
      const term = search.value.toLowerCase().trim();
      const counts = categories.map(() => 0);
      results = [];
      films.forEach((film, index) => {
        const matches = (film.title + ' ' + film.prompt).toLowerCase().includes(term);
        const includes = id => matches && (!id || film.categories.includes(categories[id]));
        categories.forEach((_, id) => { if (includes(id)) counts[id]++; });
        cards[index].hidden = !includes(selected);
        if (!cards[index].hidden) results.push(index);
      });
      $$('#categories button').forEach((button, i) => { button.textContent = `${labels[i]} (${counts[i]})`; });
      $('#empty').hidden = !!results.length;
    }
    search.oninput = filter;
    filter();

    const rates = [.5, 1, 1.5];
    choices($('#rates'), rates.map(r => r + '×'), i => { rate = player.playbackRate = rates[i]; }, 1);
    function show(index, start = 0) {
      current = results.indexOf(index);
      const film = films[index];
      $('#film-title').textContent = film.title;
      $('#film-number').textContent = `${pad(current+1)} / ${pad(results.length)}`;
      $('#prompt').textContent = film.prompt;
      player.src = film.src;
      player.defaultPlaybackRate = player.playbackRate = rate;
      player.currentTime = start;
      const mark = choices($('#jumps'), film.shots.map((shot, j) => `Shot ${j+1} · ${shot.start.toFixed(1)}s`), j => {
        player.currentTime = film.shots[j].start;
        play(player);
      });
      player.ontimeupdate = () => mark(activeShot(film, player));
      if (!dialog.open) { dialog.showModal(); updateMedia(); }
      play(player);
    }
    $$('[data-dir]', dialog).forEach(b => {
      b.onclick = () => show(results[wrap(current + Number(b.dataset.dir), results.length)]);
    });
    dialog.onclose = () => {
      player.pause();
      player.removeAttribute('src');
      player.load();
    };
  }

  function studio() {
    const matrix = $('#matrix');
    const slider = $('#scrubber');
    const toggle = $('#sync-play');
    const baseline = $('#baselines');
    const speed = $('#speed');
    const clock = $('#clock');
    let videos = [], caseIndex = 0, spotlight = false, opponent = 1;
    let visible = false, wanted = !reduced.matches, ready = false, frame, time = 0;
    function code(t) {
      return `${pad(Math.floor(t / 60))}:${(t % 60).toFixed(1).padStart(4, '0')}`;
    }
    function display(t) {
      time = t;
      slider.value = t;
      clock.textContent = code(t) + ' / ' + code(+slider.max);
      slider.style.setProperty('--elapsed', (100 * t / +slider.max) + '%');
    }
    function seek(t) {
      display(t);
      videos.forEach(v => { if (v.readyState) v.currentTime = Math.min(v.duration, t); });
    }
    function running() { return wanted && visible && ready && backgroundAllowed(); }
    function tick() {
      if (!running() || scrolling) return;
      const master = videos[0];
      if (master.ended) { seek(0); update(); return; }
      display(master.currentTime);
      for (const v of videos.slice(1)) {
        if (time >= v.duration) continue;
        if (!v.seeking && Math.abs(v.currentTime - time) > .09) v.currentTime = time;
        if (v.paused && !v.ended) play(v);
      }
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      const active = running();
      toggle.innerHTML = active ? icon('pause') + 'Pause All' : icon('play') + 'Play All';
      videos.forEach(v => {
        if (active && !scrolling && time < v.duration) play(v);
        else v.pause();
      });
      if (active && !scrolling) frame = requestAnimationFrame(tick);
    }
    function build() {
      const item = cases[caseIndex];
      $('#case-name').textContent = item.title + ' · ' + item.shots + ' Shots';
      $('#case-prompt').textContent = item.prompt;
      baseline.hidden = !spotlight;
      matrix.classList.toggle('spotlight', spotlight);
      ready = false;
      update();
      matrix.replaceChildren();
      const shown = spotlight ? [methods[0], methods[opponent]] : methods;
      videos = shown.map(method => {
        const card = document.createElement('article');
        card.className = 'panel ' + method.type;
        card.innerHTML = `<h4>${method.type === 'ours' ? icon('crown') + 'CineMem (Ours)' : method.name}</h4>
          <video playsinline muted preload="none" aria-label="${method.name}"></video><span>${method.badge}</span>`;
        matrix.append(card);
        const v = $('video', card);
        v.src = `./static/comparison/${item.id}/${method.file}`;
        v.defaultPlaybackRate = v.playbackRate = +speed.value;
        v.onloadedmetadata = () => {
          if (!v.isConnected || ready || videos.some(video => !video.readyState)) return;
          slider.max = videos[0].duration;
          ready = true;
          seek(time);
          update();
        };
        return v;
      });
      if (visible) load();
    }
    function load() {
      videos.forEach(v => { v.preload = 'auto'; });
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        scrollUpdates.add(update);
        load();
      } else scrollUpdates.delete(update);
      update();
    }).observe(matrix);
    mediaUpdates.push(update);
    choices($('#case-tabs'), cases.map((item, i) => `Case ${pad(item.id)} · ${i === 2 ? 'Coastal Dock' : item.title}`), i => {
      caseIndex = i;
      display(0);
      build();
    }, 0, $('#studio'));
    choices($('#modes'), ['8-Way Sync Matrix', 'Head-to-Head Spotlight'], i => { spotlight = !!i; build(); });
    choices(baseline, methods.slice(1).map(m => m.name), i => { opponent = i + 1; build(); });
    toggle.onclick = () => { wanted = !running(); update(); };
    $('#sync-reset').onclick = () => { seek(0); update(); };
    slider.oninput = () => { seek(+slider.value); update(); };
    speed.onchange = () => videos.forEach(v => { v.playbackRate = +speed.value; });
    build();
  }

  function dashboard() {
    const panel = $('#dashboard');
    const metrics = ['PTCS ↑','Revisit Avg ↑','All-Pair Avg ↑','Trans. Ctrl ↑'];
    const number = value => parseFloat(value);
    function table(data, rows = data.rows, label = data.title) {
      const {columns} = data;
      const best = columns.map((column, i) => {
        const values = rows.map(row => number(row[i]));
        if (column.endsWith('↑') || data === tables[2]) return Math.max(...values);
        if (data === tables[4] && i > 1) return Math.min(...values);
        return NaN;
      });
      return `<div class="table-scroll" tabindex="0" role="region" aria-label="${label}">
        <table aria-label="${label}"><thead><tr>${columns.map(col => `<th scope="col">${col}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([method, ...values]) => `<tr class="${method.includes('CineMem') ? 'ours' : ''}"><th scope="row">${method}</th>
          ${values.map((value,i) => `<td class="${number(value) === best[i+1] ? 'best' : ''}">${value.replace('±',' ± ')}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div>`;
    }
    function bars(data, metric, scale = 1) {
      const index = data.columns.indexOf(metric);
      const rows = [...data.rows];
      if (scale === 1) rows.sort((a,b) => number(b[index]) - number(a[index]));
      return rows.map(row => {
        const name = row[0];
        const type = name.includes('CineMem') ? 'ours' : methods.find(m => m.name === name)?.type;
        return `<div class="bar ${type}"><span>${name}</span>
          <div class="meter"><i style="width:${100 * number(row[index]) / scale}%"></i></div>
          <b>${row[index].split('±')[0]}</b></div>`;
      }).join('');
    }
    function render(index) {
      const data = tables[index];
      if (index < 2) {
        panel.innerHTML = `<div id="metrics" class="choices" role="group" aria-label="Featured metric"></div>
          <div id="chart"></div><p class="fine">Higher is better ↑ · Best values in gold</p>${table(data)}`;
        const chart = $('#chart');
        function draw(i) { chart.innerHTML = bars(data, metrics[i]); }
        choices($('#metrics'), metrics, draw);
        draw(0);
      } else if (index === 2) {
        panel.innerHTML = `<h3>Mean opinion scores · 1–5</h3>
          <div class="study">${data.columns.slice(1).map(col =>
            `<div><h4>${col}</h4>${bars(data, col, 5)}</div>`).join('')}</div>${table(data)}`;
      } else if (index === 3) {
        panel.innerHTML = data.groups.map(([name, rows]) => `<h3>${name}</h3>${table(data, rows, name)}`).join('');
      } else {
        panel.innerHTML = `<h3>Theoretical FLOPs · 15s / 21 chunks on Wan2.1-T2V-1.3B</h3>${table(data)}
          <ul><li>CineMem uses <strong>31.5% fewer TFLOPs</strong> than full history and scales to 60 chunks (~45s).</li>
          <li>At <strong>97.0%</strong> of CausalCine’s throughput, PTCS improves by <strong>+10.0%</strong>, Revisit-Pair by <strong>+4.2%</strong> and All-Pair by <strong>+4.0%</strong>.</li></ul>
          <div id="tradeoff"></div>`;
        plate(figures[4], $('#tradeoff'));
      }
    }
    choices($('#bench-tabs'), tables.map(t => t.title), render, 0, panel);
    render(0);
  }

  function citation() {
    $('#citation').textContent = bibtex;
    const toast = $('#toast');
    let dismiss;
    $$('[data-copy]').forEach(button => {
      const original = button.innerHTML;
      let reset;
      button.onclick = async () => {
        try {
          await navigator.clipboard.writeText(bibtex);
        } catch {
          const field = document.createElement('textarea');
          field.value = bibtex;
          field.className = 'clipboard';
          document.body.append(field);
          field.select();
          const success = document.execCommand('copy');
          field.remove();
          button.focus({preventScroll: true});
          if (!success) {
            location.hash = 'bibtex';
            window.getSelection().selectAllChildren($('#citation'));
            return;
          }
        }
        button.innerHTML = icon('check') + 'Copied!';
        toast.textContent = 'BibTeX copied to clipboard';
        toast.classList.add('show');
        clearTimeout(dismiss);
        clearTimeout(reset);
        reset = setTimeout(() => { button.innerHTML = original; }, 2000);
        dismiss = setTimeout(() => toast.classList.remove('show'), 2200);
      };
    });
  }

  dialogs();
  feature();
  memoryLab();
  paperFigures();
  screeningRoom();
  studio();
  dashboard();
  citation();
  navigation();
})();
