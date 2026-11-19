export function NativeDocContent({ html }: { html: string }) {
  // HTML is converted, sanitized and checked against the Word source at build time.
  return <div className="docx-content" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function SourceDocumentNotes({ notes }: { notes: string[] }) {
  if (!notes.length) return null;
  return (
    <details className="docx-source-metadata">
      <summary>Document notes</summary>
      <ul>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </details>
  );
}

export function DocxDownload({ href }: { href: string }) {
  return (
    <div className="docx-download-footer">
      <a
        className="inline-flex items-center rounded-md bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground no-underline transition-opacity hover:opacity-90"
        href={href}
        download
      >
        Download DOCX
      </a>
    </div>
  );
}
