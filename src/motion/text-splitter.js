/**
 * Splits headings into accessible 3D character spans inside perspective containers.
 * Preserves full screen-reader text via aria-label on the parent element.
 */
export function splitText3D(el) {
  if (!el || el.dataset.splitDone === '1') {
    return el ? [...el.querySelectorAll('.char-3d')] : [];
  }

  const rawText = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', rawText);
  el.dataset.originalText = rawText;
  el.dataset.splitDone = '1';

  const words = rawText.split(' ');
  el.innerHTML = '';

  const chars = [];
  words.forEach((word, wIdx) => {
    const wordSpan = document.createElement('span');
    wordSpan.className = 'word-3d';
    wordSpan.setAttribute('aria-hidden', 'true');

    for (const ch of word) {
      const charSpan = document.createElement('span');
      charSpan.className = 'char-3d';
      charSpan.textContent = ch;
      wordSpan.appendChild(charSpan);
      chars.push(charSpan);
    }

    el.appendChild(wordSpan);
    if (wIdx < words.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
  });

  return chars;
}

export function splitWords3D(el) {
  if (!el || el.dataset.splitDone === '1') {
    return el ? [...el.querySelectorAll('.word-3d')] : [];
  }

  const rawText = el.textContent.replace(/\s+/g, ' ').trim();
  el.setAttribute('aria-label', rawText);
  el.dataset.originalText = rawText;
  el.dataset.splitDone = '1';

  const words = rawText.split(' ');
  el.innerHTML = '';

  const wordNodes = [];
  words.forEach((word, wIdx) => {
    const wordSpan = document.createElement('span');
    wordSpan.className = 'word-3d';
    wordSpan.setAttribute('aria-hidden', 'true');
    wordSpan.textContent = word;
    el.appendChild(wordSpan);
    wordNodes.push(wordSpan);
    if (wIdx < words.length - 1) {
      el.appendChild(document.createTextNode(' '));
    }
  });

  return wordNodes;
}

export function restoreSplitText(el) {
  if (!el || el.dataset.splitDone !== '1') return;
  el.textContent = el.dataset.originalText || el.textContent;
  delete el.dataset.splitDone;
}
