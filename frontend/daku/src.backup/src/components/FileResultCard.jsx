import { fileType } from "../config/fileTypes.js";
import { fileUrl } from "../api/files.js";
export default function FileResultCard({ result }) {
  const t = fileType(result.tool), url = fileUrl(result.download_url);
  return (
    <div className="card file">
      <span className="ficon" aria-hidden>{t.icon}</span>
      <div className="fmeta"><b>{t.label}</b><span>{result.filename}</span></div>
      <div className="factions">
        <a className="btn" href={url} target="_blank" rel="noreferrer">Open</a>
        <a className="btn primary" href={url} download={result.filename}>Download</a>
      </div>
    </div>
  );
}
