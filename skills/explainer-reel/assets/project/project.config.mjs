// The only file every builder reads for per-video settings. Change these first in a new project.
export const SLUG = "__SLUG__"; // composition id; the scene file is compositions/<SLUG>.html
export const TITLE = "__TITLE__";
export const BRAND = "__BRAND__";

// Light paper ground for drawn scenes. Pick MAIN, MAIND and MAIN_LT from the subject itself (leaf green for bananas).
export const P = {
  INK: "#1b1c1d",
  PAPER: "#f1ebdf",
  PAPER_HI: "#f6f1e7",
  PAPER_LO: "#e4dac6",
  CARD: "#fbf8f1",
  AMBER: "#e3a03a", // number plaques, highlighted title word
  AMD: "#a35f0c", // numbers in text
  RED: "#b8322a", // stamps, alarms
  MAIN: "#4f8f8c", // the video's own colour
  MAIND: "#2f6b62", // its dark version, for text on paper
  MAIN_LT: "#9fd8d0", // its light version, for captions on dark photos
};

// [line id, seconds of picture after the voice ends, lead before the voice starts]
// One entry per assets/voice/<id>.txt. The hook leads by 0.05 s, so the first second already speaks.
// The last line's gap (about 3.5 s) leaves room to read the question and to loop back to frame 0.
export const ORDER = [
  ["hook", 0.5, 0.05],
  ["cta", 3.5, 0.1],
];

// Caption word colours: m = numbers (amber), f = alarm words (red), e = subject words (main colour).
// Edit this with an editor, not a shell one-liner: shells eat the backslashes and the pattern fails silently.
export const CAPTION_HILITE = {
  m: /\d/,
  f: /^\W?(never|deadly|wrecked)\b/i,
  e: /^\W?(subjectword)\b/i,
};
