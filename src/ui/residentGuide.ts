import residents from '../data/residents.json';
import './residentGuide.css';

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
  book.setAttribute('aria-label', '栖木镇居民手册');
  book.innerHTML = `
    <div class="resident-page">
      <img class="resident-card" alt="" draggable="false">
      <p class="resident-sr" aria-live="polite"></p>
      <p class="resident-notice" role="status" hidden></p>
    </div>`;
  const page = book.querySelector<HTMLElement>('.resident-page')!;
  const card = book.querySelector<HTMLImageElement>('.resident-card')!;
  const description = book.querySelector<HTMLElement>('.resident-sr')!;
  const notice = book.querySelector<HTMLElement>('.resident-notice')!;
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
    card.src = resident.url;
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
  const closeButton = addControl('关闭居民手册', [94, 1.6, 4.9, 8.3], () => book.close());
  closeButton.autofocus = true;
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
      else turn(current + (event.key === 'ArrowLeft' ? -1 : 1));
    } else if (event.code === 'KeyI') {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true, signal: events.signal });

  root.append(book);
  turn(0);
  book.showModal();
  for (const resident of pages.slice(1)) new Image().src = resident.url;
}
