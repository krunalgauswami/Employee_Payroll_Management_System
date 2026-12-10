import { useState, useRef, useEffect } from 'react';

export default function DownloadButton({ onExcel, onPDF, disabled = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div className="download-wrapper" ref={ref}>
      <button
        className="btn-download"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          width="16"
          height="16"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        Download
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          width="12"
          height="12"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="download-menu">
          <button
            className="download-item"
            onClick={() => {
              setOpen(false);
              onExcel && onExcel();
            }}
          >
            <span className="download-icon excel">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path
                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
                  opacity="0.3"
                />
                <path
                  d="M14 2v6h6"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                />
                <text
                  x="12"
                  y="18"
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill="currentColor"
                >
                  XLS
                </text>
              </svg>
            </span>
            <div>
              <div className="download-title">Excel (.xlsx)</div>
              <div className="download-desc">Spreadsheet format</div>
            </div>
          </button>

          <button
            className="download-item"
            onClick={() => {
              setOpen(false);
              onPDF && onPDF();
            }}
          >
            <span className="download-icon pdf">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                <path
                  d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
                  opacity="0.3"
                />
                <path
                  d="M14 2v6h6"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                />
                <text
                  x="12"
                  y="18"
                  textAnchor="middle"
                  fontSize="7"
                  fontWeight="700"
                  fill="currentColor"
                >
                  PDF
                </text>
              </svg>
            </span>
            <div>
              <div className="download-title">PDF Document</div>
              <div className="download-desc">Print-ready format</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}