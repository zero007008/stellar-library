import React from 'react';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Bookshelf3D({ books = [], onOpen }) {
  const [offset, setOffset] = React.useState(0);
  const visibleBooks = books.slice(offset, offset + 6);
  const canPrev = offset > 0;
  const canNext = offset + 6 < books.length;

  return <section className="stellar-library-scene" aria-label="Interactive 3D bookshelf">
    <div className="shelf-scene-top">
      <div><span className="shelf-kicker">THE READING ROOM · 01</span><h3>On the shelf<span>.</span></h3><p>Choose a spine, pull a story closer, and explore.</p></div>
      <div className="shelf-controls">
        <span>{books.length ? String(offset + 1).padStart(2,'0') : '00'} — {String(Math.min(offset + 6, books.length)).padStart(2,'0')} <i>/ {String(books.length).padStart(2,'0')}</i></span>
        <button aria-label="Previous books" disabled={!canPrev} onClick={()=>setOffset(v=>Math.max(0,v-6))}><ChevronLeft size={17}/></button>
        <button aria-label="Next books" disabled={!canNext} onClick={()=>setOffset(v=>Math.min(Math.max(0,books.length-6),v+6))}><ChevronRight size={17}/></button>
      </div>
    </div>
    {books.length ? <div className="shelf-perspective">
      <div className="shelf-back-wall"><div className="shelf-wall-light"/></div>
      <div className="shelf-books-row">
        {visibleBooks.map((book,index)=><button className="shelf-book" key={book.id} style={{'--book-index':index,'--book-h':(184 + (index%3)*9)+'px'}} onClick={()=>onOpen(book)} aria-label={'Open '+book.title}>
          <span className="shelf-book-pages"/>
          <span className="shelf-book-cover">{book.cover ? <img src={book.cover} alt="" loading="lazy"/> : <span className="shelf-book-fallback">{book.title}</span>}<span className="shelf-book-shine"/></span>
          <span className="shelf-book-spine">{book.title}</span>
          <span className="shelf-book-meta">{book.author}</span>
          <span className="shelf-book-open"><BookOpen size={13}/> Open book <ArrowUpRight size={12}/></span>
        </button>)}
      </div>
      <div className="shelf-plank"><span/></div>
      <div className="shelf-plank-shadow"/>
    </div> : <div className="shelf-empty">No books in this section yet.</div>}
    <div className="shelf-footnote"><span>✳</span> A collection made to be explored <span className="shelf-footnote-line"/></div>
  </section>;
}
