/** Cercador de la taula de dreceres per aplicació. */

export function initShortcutSearch() {
  const input = document.getElementById('shortcut-search');
  if (!input) return;

  input.addEventListener('input', () => {
    const query = input.value.toLowerCase().trim();
    document.querySelectorAll('#apps-shortcut-table tbody tr').forEach((row) => {
      const text = row.textContent.toLowerCase();
      row.style.display = text.includes(query) ? '' : 'none';
    });
  });
}
