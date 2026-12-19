// Register a new tool here. The sidebar renders from this list.
// `busy` is the status text shown while the tool runs.

export const TOOLS = [
  {
    id: "chat",
    name: "Chat",
    icon: "💬",
    description: "Ask anything",
    busy: "VOLVOX is thinking..."
  },
  {
    id: "web",
    name: "Web Search",
    icon: "🌐",
    description: "Search the internet",
    busy: "VOLVOX is searching the web..."
  },
  {
    id: "code",
    name: "Code",
    icon: "💻",
    description: "Run Python code",
    busy: "VOLVOX is running your code..."
  },
  {
    id: "ppt",
    name: "PowerPoint",
    icon: "📊",
    description: "Create presentations",
    busy: "VOLVOX is creating your PowerPoint..."
  },
  {
    id: "excel",
    name: "Excel",
    icon: "📈",
    description: "Create spreadsheets",
    busy: "VOLVOX is generating your Excel file..."
  },
  {
    id: "word",
    name: "Word",
    icon: "📝",
    description: "Write documents",
    busy: "VOLVOX is writing your Word document..."
  },
  {
    id: "pdf",
    name: "PDF",
    icon: "📕",
    description: "Create PDF files",
    busy: "VOLVOX is building your PDF..."
  },
  // {
  //   id: "image",
  //   name: "Image Generator",
  //   icon: "🖼️",
  //   description: "Generate images",
  //   busy: "VOLVOX is drawing..."
  // },
];

export const getTool = (id) =>
  TOOLS.find((t) => t.id === id) || TOOLS[0];