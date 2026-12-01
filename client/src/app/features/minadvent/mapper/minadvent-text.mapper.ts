export class MinAdventTextMapper {
  public static toPlainText(value: string): string {
    const container = document.createElement('div');
    container.innerHTML = value;
    let text = Array.from(container.childNodes)
      .map((node) => this.textFromNode(node))
      .join('')
      .replaceAll(String.fromCodePoint(160), ' ')
      .replace(/\r\n?/g, '\n')
      .replace(/\n{3,}/g, '\n\n');

    while (text.endsWith('\n')) {
      text = text.slice(0, -1);
    }
    return text;
  }

  private static textFromNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent ?? '';
    }
    if (node instanceof HTMLBRElement) {
      return '\n';
    }

    const text = Array.from(node.childNodes)
      .map((child) => this.textFromNode(child))
      .join('');
    return node instanceof HTMLElement && ['DIV', 'LI', 'P'].includes(node.tagName) ? `${text}\n` : text;
  }
}
