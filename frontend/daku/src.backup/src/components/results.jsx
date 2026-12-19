import { Markdown, CodeBlock } from "../lib/markdown.jsx";
import FileResultCard from "./FileResultCard.jsx";
// Result registry: add a backend result type by adding one entry. Each receives { result }.
const Text = ({ result }) => <Markdown text={result.message} />;
const Table = ({ result }) => (
  <>{result.message && <Markdown text={result.message} />}
    <div className="tablewrap"><table><thead><tr>{result.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
      <tbody>{result.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j}>{v}</td>)}</tr>)}</tbody></table></div></>
);
const Image = ({ result }) => <img className="img" src={result.url} alt={result.message || "Generated image"} />;
const Search = ({ result }) => (
  <><Markdown text={result.message} />
    {result.results?.map((r) => <a key={r.url} className="card link" href={r.url} target="_blank" rel="noreferrer"><b>{r.title}</b><span>{r.snippet}</span></a>)}</>
);
export const RESULT_RENDERERS = {
  chat: Text, task: Text, file: FileResultCard, table: Table, image: Image, search: Search,
  code: ({ result }) => <><Markdown text={result.message} /><CodeBlock code={result.code} lang={result.language} /></>,
};
export const renderResult = (result) => {
  const C = RESULT_RENDERERS[result.type] || Text;
  return <C result={result} />;
};
