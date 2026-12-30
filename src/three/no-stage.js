// Stand-in for Stage3D when WebGL is unavailable: same calls as the text pages use, no drawing.
export class NoStage {
  available = false;
  attach() {}
  setField() {}
  clearSight() {}
}
