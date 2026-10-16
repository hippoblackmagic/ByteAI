// Add new file kinds here (key = `tool` returned by backend).
export const FILE_TYPES = {
  ppt: { label: "PowerPoint created", icon: "📊" },
  excel: { label: "Excel created", icon: "📈" },
  word: { label: "Word document created", icon: "📝" },
  pdf: { label: "PDF created", icon: "📕" },
};
export const fileType = (tool) => FILE_TYPES[tool] || { label: "File created", icon: "📄" };
