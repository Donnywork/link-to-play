export function isIkanbot(host) {
  return host === 'ikanbot.com' || host.endsWith('.ikanbot.com');
}

export function sitePattern(input) {
  const text = input.trim();
  if (!text || /[\s*]/.test(text)) throw Error('Enter one hostname or site URL.');
  const url = new URL(text.includes('://') ? text : 'https://' + text);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw Error('Use an HTTP or HTTPS site without login details.');
  return '*://' + url.hostname + '/*';
}

export function mediaURL(raw, base) {
  if (!raw) return null;
  try {
    const url = new URL(raw, base);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

const feature = /^(?:正片|高清|高清版|正式版|完整版|HD.*|BD.*|(?:720|1080|2160)P|4K|超清|中字|国语|粤语)$/i;
export function episodeKey(label) {
  const numbered = label.match(/^第\s*0*(\d+)\s*[集话話期](?:完结|完結)?$/);
  if (numbered) return '第' + Number(numbered[1]) + '集';
  return feature.test(label) ? 'Movie' : label;
}

export function discover(doc, builtin) {
  const groups = new Map();
  let selected;
  function add(raw, label, episode, element, type, active) {
    const url = mediaURL(raw, doc.baseURI);
    if (!url) return;
    if (!groups.has(episode)) groups.set(episode, new Map());
    const bucket = groups.get(episode);
    if (!bucket.has(url)) bucket.set(url, { url, labels: [], controls: [], type });
    const entry = bucket.get(url);
    if (!entry.labels.includes(label)) entry.labels.push(label);
    entry.controls.push(element);
    if (active) selected = episode;
  }
  if (builtin) {
    const lists = doc.querySelectorAll('#lineContent .line-res');
    lists.forEach((list, index) => {
      for (const el of list.querySelectorAll('[udata]')) {
        const label = el.textContent.trim();
        if (!label) continue;
        add(el.getAttribute('udata'), '线路' + (index + 1) + ' · ' + label,
          episodeKey(label), el, 'route', el.matches('.active,.selected,[aria-current="true"]'));
      }
    });
  } else {
    for (const el of doc.querySelectorAll('video, video source, a[href]')) {
      const link = el.tagName === 'A';
      const url = link ? el.href : el.currentSrc || el.src;
      if (link && !/\.(?:m3u8|mp4|webm|ogv|m4v)(?:[?#]|$)/i.test(url)) continue;
      if (el.tagName === 'VIDEO' && !el.currentSrc && !el.hasAttribute('src')) continue;
      const name = el.title || (link && el.textContent.trim()) || 'Video';
      add(url, name.slice(0,100), 'Page videos', el, el.type || '', false);
    }
  }
  return { groups, selected: selected || groups.keys().next().value };
}
