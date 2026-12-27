// The slot for the trained model. No model exists yet, so there is no result to give.
// When one does: put its ONNX file in model/, name it in model/model.json, and make `predict` run it.
// Until `predict` returns a real output, the app shows "No result". Never return a placeholder number.

export async function modelStatus() {
  try {
    const { file } = await (await fetch("model/model.json")).json();
    return file ? "unsupported" : "none";
  } catch {
    return "none";
  }
}

export async function predict(_view) {
  return null;
}
