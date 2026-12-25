import { useEffect, useRef, useState } from "react";

const W = 600, H = 200;

// Draw a signature with a finger, pen or mouse, or add a picture of it. onChange gets a PNG data URL, or "" when empty.
// "initial" is a saved signature that is filled in already.
export default function SignaturePad({ onChange, label = "Signature", initial = "" }) {
  const canvas = useRef(null), drawing = useRef(false);
  const [has, setHas] = useState(false), [error, setError] = useState("");

  useEffect(() => {
    const pen = canvas.current.getContext("2d");
    pen.lineWidth = 3.2;
    pen.lineCap = pen.lineJoin = "round";
    pen.strokeStyle = "#0b1f4d";
  }, []);

  useEffect(() => {
    if (!initial) return undefined;
    let live = true;
    const image = new Image();
    image.onload = () => {
      if (!live || !canvas.current) return;
      canvas.current.getContext("2d").drawImage(image, 0, 0, W, H);
      setHas(true);
      onChange(initial);
    };
    image.src = initial;
    return () => { live = false; };
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  const at = (e) => {
    const box = canvas.current.getBoundingClientRect();
    return [((e.clientX - box.left) * W) / box.width, ((e.clientY - box.top) * H) / box.height];
  };
  const done = () => { setHas(true); setError(""); onChange(canvas.current.toDataURL("image/png")); };
  const down = (e) => {
    canvas.current.setPointerCapture(e.pointerId);
    drawing.current = true;
    const pen = canvas.current.getContext("2d"), [x, y] = at(e);
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + 0.1, y);
    pen.stroke();
  };
  const move = (e) => {
    if (!drawing.current) return;
    const pen = canvas.current.getContext("2d");
    pen.lineTo(...at(e));
    pen.stroke();
  };
  const up = () => { if (drawing.current) { drawing.current = false; done(); } };
  const clear = () => { canvas.current.getContext("2d").clearRect(0, 0, W, H); setHas(false); setError(""); onChange(""); };

  function upload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file), image = new Image();
    image.onload = () => {
      const pen = canvas.current.getContext("2d"), scale = Math.min(W / image.width, H / image.height);
      pen.clearRect(0, 0, W, H);
      pen.drawImage(image, (W - image.width * scale) / 2, (H - image.height * scale) / 2, image.width * scale, image.height * scale);
      URL.revokeObjectURL(url);
      // A photo makes a big PNG: the server takes a small one only
      if (canvas.current.toDataURL("image/png").length > 90000) { clear(); return setError("That picture is too detailed. Please draw the signature, or use a plain scan on white."); }
      done();
    };
    image.onerror = () => { URL.revokeObjectURL(url); setError("That file is not a picture."); };
    image.src = url;
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-bold text-stone-900">{label}</p>
      <canvas ref={canvas} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={`${label}: draw here`}
        className="aspect-[3/1] w-full touch-none rounded-[10px] border-2 border-dashed border-stone-400 bg-white" />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-stone-600">{has ? "Signature added" : "Sign inside the box"}</span>
        <span className="flex gap-4">
          <label className="inline-flex min-h-11 cursor-pointer items-center font-bold underline underline-offset-4">Add a picture<input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={upload} /></label>
          <button type="button" onClick={clear} className="min-h-11 font-bold underline underline-offset-4">Clear</button>
        </span>
      </div>
      {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
    </div>
  );
}
