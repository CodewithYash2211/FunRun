import type { View } from "react-native";

export async function shareCard(view: View) {
  const svg = (view as unknown as HTMLElement).querySelector("svg");
  if (!svg) throw Error("The story is still loading.");
  const image = svg.cloneNode(true) as SVGSVGElement;
  image.setAttribute("width", "1080");
  image.setAttribute("height", "1920");
  const source = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(image)], {
      type: "image/svg+xml;charset=utf-8",
    }),
  );
  try {
    const bitmap = new Image();
    bitmap.src = source;
    await bitmap.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const context = canvas.getContext("2d");
    if (!context) throw Error("Image export is unavailable in this browser.");
    context.drawImage(bitmap, 0, 0, 1080, 1920);
    const file = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value ? resolve(value) : reject(Error("Could not export the story.")),
        "image/png",
      ),
    );
    const url = URL.createObjectURL(file);
    const download = document.createElement("a");
    download.href = url;
    download.download = "FunRun-story.png";
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } finally {
    URL.revokeObjectURL(source);
  }
}
