// Shows a reply with paragraphs, numbered steps, bullet points and **bold** words.

function bold(text) {
  return text.split("**").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

// "1. Sign in" is a step, "- Free cancel" is a point, everything else is a paragraph
function readLine(line) {
  const step = line.match(/^(\d+)[.)]\s+(.*)/);
  if (step) return { type: "ol", start: Number(step[1]), text: step[2] };
  const point = line.match(/^[-*•]\s+(.*)/);
  if (point) return { type: "ul", text: point[1] };
  return { type: "p", text: line };
}

// lines of the same list that follow each other go into one block
function readBlocks(text) {
  const blocks = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const { type, start, text: words } = readLine(line);
    const last = blocks[blocks.length - 1];
    if (type !== "p" && last?.type === type) last.items.push(words);
    else blocks.push({ type, start, items: [words] });
  }
  return blocks;
}

export default function ChatText({ text, writing }) {
  return (
    <div className={writing ? "chatbot-msg chatbot-writing" : "chatbot-msg"}>
      {readBlocks(text).map((block, i) => {
        if (block.type === "p") return <p key={i}>{bold(block.items[0])}</p>;
        const List = block.type;
        return <List key={i} start={block.start}>{block.items.map((item, n) => <li key={n}><span>{bold(item)}</span></li>)}</List>;
      })}
    </div>
  );
}
