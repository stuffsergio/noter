import { common, createLowlight } from "lowlight";

export const lowlight = createLowlight(common);

const PREFERRED = [
  ["javascript", "JavaScript"],
  ["typescript", "TypeScript"],
  ["python", "Python"],
  ["json", "JSON"],
  ["html", "HTML"],
  ["css", "CSS"],
  ["bash", "Bash"],
  ["markdown", "Markdown"],
  ["sql", "SQL"],
  ["java", "Java"],
  ["go", "Go"],
  ["rust", "Rust"],
  ["xml", "XML"],
  ["yaml", "YAML"],
  ["c", "C"],
  ["cpp", "C++"],
  ["php", "PHP"],
  ["ruby", "Ruby"],
  ["swift", "Swift"],
  ["kotlin", "Kotlin"],
];

const available = new Set(lowlight.listLanguages());

export const codeLanguages = PREFERRED.filter(([name]) => available.has(name));
