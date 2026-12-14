export async function copyText(text, setCopied, en) {
  try {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  } catch {
    setCopied(false);
    window.alert(en ? 'Copy failed. Check clipboard permissions.' : 'Не удалось скопировать. Проверьте доступ к буферу обмена.');
  }
}
