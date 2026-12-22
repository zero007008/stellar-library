import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import ePub from 'epubjs';
import { getOfflineBook } from './lib/offline.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export default function BookReader({ book, onClose }) {
  const canvasRef = useRef(null);
  const epubRef = useRef(null);
  const renditionRef = useRef(null);
  const pdfRef = useRef(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    async function start() {
      setLoading(true);
      setError('');
      try {
        let blob = null;
        if (!navigator.onLine) {
          const saved = await getOfflineBook(book.id);
          if (!saved?.blob) throw new Error('This book has not been downloaded for offline reading.');
          blob = saved.blob;
        } else if (book.fileUrl) {
          const response = await fetch(book.fileUrl);
          if (!response.ok) throw new Error('Could not load the book file.');
          blob = await response.blob();
        } else {
          throw new Error('No PDF or EPUB file has been uploaded for this title yet.');
        }
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const format = (book.format || book.fileUrl || book.pdf_path || book.epub_path || '').toLowerCase();
        if (format.includes('epub')) {
          const epubBook = ePub(objectUrl);
          const rendition = epubBook.renderTo(epubRef.current, { width: '100%', height: '100%', flow: 'paginated', spread: 'none' });
          renditionRef.current = rendition;
          await rendition.display();
          epubRef.current.__epubBook = epubBook;
        } else {
          const bytes = await blob.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
          if (cancelled) { await pdf.destroy(); return; }
          pdfRef.current = pdf;
          setPages(pdf.numPages);
          await renderPdfPage(pdf, 1);
        }
      } catch (e) {
        if (!cancelled) setError(e.message || 'The reader could not open this file.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    async function renderPdfPage(pdf, number) {
      const pageData = await pdf.getPage(number);
      const viewport = pageData.getViewport({ scale: Math.min(1.5, (window.innerWidth - 44) / pageData.getViewport({ scale: 1 }).width) });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      const context = canvas.getContext('2d');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await pageData.render({ canvasContext: context, viewport }).promise;
    }
    start();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (renditionRef.current) renditionRef.current.destroy().catch(() => {});
      if (epubRef.current?.__epubBook) epubRef.current.__epubBook.destroy();
      if (pdfRef.current) pdfRef.current.destroy();
    };
  }, [book]);

  async function changePage(direction) {
    if (renditionRef.current) {
      if (direction > 0) await renditionRef.current.next();
      else await renditionRef.current.prev();
      return;
    }
    if (!pdfRef.current) return;
    const next = Math.max(1, Math.min(pages, page + direction));
    if (next === page) return;
    const data = await pdfRef.current.getPage(next);
    const viewport = data.getViewport({ scale: Math.min(1.5, (window.innerWidth - 44) / data.getViewport({ scale: 1 }).width) });
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await data.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    setPage(next);
  }

  return <div className="reader-overlay">
    <header className="reader-toolbar">
      <button onClick={onClose}><X size={18}/> Close reader</button>
      <strong>{book.title}</strong>
      <span>{pages ? 'Page ' + page + ' / ' + pages : (book.format || 'EPUB').toUpperCase()}</span>
    </header>
    <div className="reader-stage">
      {loading && <div className="reader-message">Preparing your reading space…</div>}
      {error && <div className="reader-message reader-error">{error}<button onClick={onClose}>Return to book</button></div>}
      <canvas ref={canvasRef} className="pdf-canvas" style={{display:!loading&&!error&&pdfRef.current?'block':'none'}}/>
      <div ref={epubRef} className="epub-canvas" style={{display:!loading&&!error&&renditionRef.current?'block':'none'}}/>
    </div>
    {!error && <div className="reader-controls">
      <button onClick={()=>changePage(-1)} disabled={loading}><ArrowLeft size={16}/> Previous</button>
      <span>Take your time. Read at your own pace.</span>
      <button onClick={()=>changePage(1)} disabled={loading}>Next <ArrowRight size={16}/></button>
    </div>}
  </div>;
}
