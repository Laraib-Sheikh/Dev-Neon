// Phones get their own share menu, with WhatsApp and the rest. Computers copy the text and the link.
export async function shareLink({ title, text, url, copy = url }: { title: string; text: string; url: string; copy?: string }) {
  if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title, text, url });
    } catch {
      // The visitor closed the share menu.
    }
    return "shared";
  }
  try {
    await navigator.clipboard.writeText(copy);
    return "copied";
  } catch {
    return "blocked";
  }
}
