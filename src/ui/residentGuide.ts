import residents from '../data/residents.json';
import './residentGuide.css';
import { mountFishGuide } from './fishGuide';

const images = import.meta.glob<string>('../../assets/residents/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
});

const pages = residents.map((resident) => ({
  ...resident,
  url: images[`../../assets/residents/${resident.id}.jpg`],
}));

export function openResidentGuide(root: HTMLElement, onClose: () => void): void {
  const opener = document.activeElement;
  const book = document.createElement('dialog');
  book.className = 'resident-guide';
  book.setAttribute('aria-label', '栖木镇图鉴手册');
  book.innerHTML = `
    <nav class="guide-tabs">
      <button type="button" data-guide="residents"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1h8v2h2v6h-2v2h2v2h2v3H0v-3h2v-2h2V9H2V3h2Z"/><path fill="#ffdc9f" d="M4 6h3V4h2v2h3v3h-2v2H6V9H4Z"/><path fill="#513323" d="M5 6h1v2H5zm5 0h1v2h-1Z"/></svg>镇上居民</button>
      <button type="button" data-guide="fish"><svg viewBox="0 0 18 16" aria-hidden="true"><path d="M0 6h2V4h3V2h6v2h2v2h2V4h3v9h-3v-2h-2v1h-2v2H5v-2H2v-2H0Z"/><path fill="#c57d38" d="M3 6h2v2H3Zm4 1h3v2H7Z"/></svg>鱼类图鉴</button>
      <button type="button" class="guide-close">关闭 Esc</button>
    </nav>
    <div class="guide-body">
    <section class="fish-sheet"></section>
    <div class="resident-page" hidden>
      <img class="resident-card" alt="" draggable="false">
      <p class="resident-sr" aria-live="polite"></p>
      <p class="resident-notice" role="status" hidden></p>
      <div class="resident-pager">
        <button type="button" data-step="-1">← 上一位</button>
        <button type="button" data-step="1">下一位 →</button>
      </div>
    </div></div>`;
  const page = book.querySelector<HTMLElement>('.resident-page')!;
  const card = book.querySelector<HTMLImageElement>('.resident-card')!;
  const description = book.querySelector<HTMLElement>('.resident-sr')!;
  const notice = book.querySelector<HTMLElement>('.resident-notice')!;
  const fish = book.querySelector<HTMLElement>('.fish-sheet')!;
  const stepFish = mountFishGuide(fish);
  const tabs = book.querySelectorAll<HTMLButtonElement>('[data-guide]');
  function showFish(active: boolean) {
    page.hidden = active;
    fish.hidden = !active;
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String((tab.dataset.guide==='fish')===active)));
  }
  // 冷启动时先保留当前页，避免第一张居民卡解码前露出空白底色。
  let request = 0;
  const residentLabel = tabs[0].lastChild!;
  tabs.forEach(tab => tab.onclick = async () => {
    const token = ++request;
    const nextFish = tab.dataset.guide === 'fish';
    if (!nextFish && page.hidden) {
      try {
        await card.decode();
      } catch {
        if (token !== request || !book.open) return;
        if (!card.naturalWidth) {
          residentLabel.textContent = '加载失败，重试';
          card.src = pages[current].url;
          return;
        }
      }
    }
    if (token !== request || !book.open) return;
    if (!nextFish) residentLabel.textContent = '镇上居民';
    showFish(nextFish);
  });
  showFish(true);
  book.querySelector<HTMLButtonElement>('.guide-close')!.onclick = () => book.close();
  const events = new AbortController();
  let current = 0;
  let noticeTimer: number | undefined;

  function addControl(label: string, rect: [number, number, number, number], onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    const [left, top, width, height] = rect;
    button.className = 'resident-hit';
    button.type = 'button';
    button.setAttribute('aria-label', label);
    Object.assign(button.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
    button.addEventListener('click', onClick);
    page.append(button);
    return button;
  }

  function turn(index: number): void {
    current = (index + pages.length) % pages.length;
    const resident = pages[current];
    if (card.getAttribute('src') !== resident.url) card.src = resident.url;
    description.textContent = `${current + 1}／${pages.length}。${resident.name}（${resident.english}），${resident.role}。性格：${resident.traits.join('、')}。${resident.bio}喜欢：${resident.likes.join('、')}。${resident.quote}`;
    entries.forEach((entry, index) => entry.setAttribute('aria-pressed', String(index === current)));
    notice.hidden = true;
  }

  function showNotice(view: string): void {
    notice.textContent = `暂未收录${pages[current].name}的${view}设定图`;
    notice.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 2400);
  }

  const entries = pages.map((resident, index) =>
    addControl(resident.name, [2, 13.8 + index * 9.84, 15.2, 9.15], () => turn(index)),
  );
  addControl('关闭居民手册', [94, 1.6, 4.9, 8.3], () => book.close());
  page.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
    button.onclick = () => turn(current + Number(button.dataset.step));
  });
  tabs[1].autofocus = true;
  addControl('立绘', [20.8, 74, 9.25, 7.5], () => turn(current));
  addControl('侧面', [30.7, 74, 9.15, 7.5], () => showNotice('侧面'));
  addControl('背面', [40.2, 74, 9.15, 7.5], () => showNotice('背面'));
  addControl('返回', [1.25, 90, 13.1, 8.8], () => book.close());
  addControl('上一位', [28.8, 90, 14.65, 8.8], () => turn(current - 1));
  addControl('下一位', [61, 90, 14.9, 8.8], () => turn(current + 1));

  book.addEventListener('close', () => {
    events.abort();
    window.clearTimeout(noticeTimer);
    book.remove();
    onClose();
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
  }, { once: true });

  window.addEventListener('keydown', (event) => {
    if (!book.open) return;
    if (event.key === 'Escape' || event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') book.close();
      else if (!fish.hidden) stepFish(event.key === 'ArrowLeft' ? -1 : 1);
      else turn(current + (event.key === 'ArrowLeft' ? -1 : 1));
    } else if (event.code === 'KeyI') {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true, signal: events.signal });

  root.append(book);
  turn(0);
  void card.decode().catch(() => {});
  book.showModal();
  card.addEventListener('load', () => {
    for (const resident of pages.slice(1)) new Image().src = resident.url;
  }, { once:true, signal:events.signal });
}
