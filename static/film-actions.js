document.addEventListener('click', async event => {
  const link = event.target.closest('.film-share');
  for (const menu of document.querySelectorAll('.film-actions[open]')) {
    if (!menu.contains(event.target)) menu.open = false;
  }
  if (!link || !link.href || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  try {
    if (navigator.share) await navigator.share({url:link.href});
    else if (navigator.clipboard) {
      await navigator.clipboard.writeText(link.href);
      link.textContent = 'Länken kopierad';
      setTimeout(() => {link.textContent = 'Dela länk';}, 2000);
      return;
    } else { location.assign(link.href); return; }
    link.closest('details').open = false;
  } catch (error) {
    if (error.name !== 'AbortError') location.assign(link.href);
  }
});
