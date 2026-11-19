import React from 'react';

export function NativeDocContent({html}) {
  // HTML is converted, sanitized and checked against the Word source at build time.
  return <div className="docx-content" dangerouslySetInnerHTML={{__html: html}} />;
}

export function SourceDocumentNotes({notes}) {
  if (!notes.length) return null;
  return (
    <details className="docx-source-metadata">
      <summary>Document notes</summary>
      <ul>{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </details>
  );
}

export function DocxDownload({href}) {
  return (
    <div className="docx-download-footer">
      <a className="button button--primary" href={href} download>
        Download DOCX
      </a>
    </div>
  );
}
